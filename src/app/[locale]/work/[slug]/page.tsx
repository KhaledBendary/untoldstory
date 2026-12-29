import "@/lib/db/register"; // server-only: publishes the DB content-source for api.ts
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetail from "@/components/pages/ProjectDetail";
import StructuredData from "@/components/StructuredData";
import { applySeoOverrides } from "@/data/seo-overrides";
import { api } from "@/lib/api";
import { isLocale, localizedPath, PRERENDER_LOCALES, DEFAULT_LOCALE, decodeSlug } from "@/lib/i18n";
import { IS_PRODUCTION_BUILD, findProjectAnyLocale, projectDetailWithFallback } from "@/lib/page-data";
import { absoluteUrl, breadcrumbSchema, buildDescription, buildTitle, cleanHeadline, cmsSeo, pageSeo, withNoindex } from "@/lib/seo";
import { videoFile, youTubeEmbedUrl, youTubeIds, youTubeThumbnail, youTubeWatchUrl } from "@/lib/youtube";
import { projectFacts, PRODUCED_BY } from "@/data/project-facts";
import { IS_TEST_SITE } from "@/lib/test-site";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** "Huawei Commercial — Huawei" reads badly; keep the client only when it adds something. */
function projectHeadline(title: string | undefined, client?: string | null, slug?: string) {
  // cleanHeadline reads the name out of the slug when the record has none —
  // the Arabic ones arrive titleless once unreadable text is scrubbed, and
  // without this every one of them was titled "The Untold Story".
  const name = cleanHeadline(title, slug);
  if (!client || name.toLowerCase().includes(client.toLowerCase())) return name;
  return `${name} — ${client}`;
}

/** Known slugs are prerendered; remaining CMS slugs still render on demand. */
/*
 * An unknown slug is a 404, not a page to build.
 *
 * With a blocking fallback, every made-up URL a crawler tried was rendered and
 * written to the ISR cache — one write per distinct URL, which is unbounded and
 * exactly what a scanner produces. Verified against production before changing
 * it: /ar/work/<random> returned MISS, then HIT on the next request.
 *
 * The cost is that a slug added in the CMS needs a deploy before it resolves.
 * generateStaticParams below reads the live lists at build time, so a redeploy
 * is all it takes.
 */
export const dynamicParams = false;

// Each locale can have its own translated slug (data.slugs — see translate/apply.ts),
// so every locale needs its own slug list, not one list reused across all of them.
export async function generateStaticParams() {
  const perLocale = await Promise.all(
    PRERENDER_LOCALES.map(async (locale) => (await slugList(locale)).map(({ slug }) => ({ locale, slug }))),
  );
  return perLocale.flat();
}

async function slugList(locale: string) {
  try {
    const portfolioData = await api.getPortfolio({ page: 1, per_page: 100, locale });
    // Only the slug each language actually serves. The English-slug address in
    // another language is forwarded by a redirect rule before routing, so it
    // needs no page of its own (see withoutForwardedSlugs).
    const seen = new Set(portfolioData.items.map((project) => project.slug));
    return [...seen].map((slug) => ({ slug }));
  } catch (e) {
    // No CMS, no project pages: fail the build so the last good deployment stays live.
    console.error("Error fetching portfolio for generateStaticParams:", e instanceof Error ? e.message : e);
    // The test version may run without the database: build it without project pages.
    if (IS_TEST_SITE) return [];
    throw e;
  }
}

function projectMeta(path: string, locale: string, title: string, description: string, image?: string | null, extra?: ReturnType<typeof cmsSeo>, canonicalSlug?: string, slugs?: Record<string, string>) {
  return applySeoOverrides(path, pageSeo({
    path, locale, title, description, image, type: "article",
    ogTitle: extra?.ogTitle ? buildTitle(extra.ogTitle, title) : title,
    ogDescription: extra?.ogDescription,
    twitterTitle: extra?.twitterTitle ? buildTitle(extra.twitterTitle, title) : title,
    twitterDescription: extra?.twitterDescription,
    canonical: extra?.canonical, nofollow: extra?.nofollow,
    slugOverride: canonicalSlug ? { basePath: "/work", canonicalSlug, slugs } : undefined,
  }), locale);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug: rawSlug, locale: raw } = await params;
  const slug = decodeSlug(rawSlug);
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const path = `/work/${slug}`;
  const fallbackTitle = buildTitle(slug.replace(/-/g, " "), slug);

  if (IS_PRODUCTION_BUILD) {
    const detail = await projectDetailWithFallback(slug, locale);
    const project = detail?.status === "ok" ? detail.data.project : null;
    if (project) {
      const h1 = project.title;
      const m = cmsSeo((project as { seo?: Record<string, unknown> }).seo);
      return withNoindex(projectMeta(path, locale, buildTitle(m.metaTitle, h1, slug), buildDescription(m.metaDescription || project.results, h1), m.ogImageUrl || project.image, m, project.canonicalSlug, project.slugs), (project as { noindex?: boolean }).noindex);
    }
    return projectMeta(path, locale, fallbackTitle, fallbackTitle);
  }

  try {
    const project = await api.getPortfolioBySlug(slug, locale);
    const h1 = project.title;
    const m = cmsSeo((project as { seo?: Record<string, unknown> }).seo);
    return projectMeta(path, locale, buildTitle(m.metaTitle, h1, slug), buildDescription(m.metaDescription || project.results, h1), m.ogImageUrl || project.image, m, project.canonicalSlug, project.slugs);
  } catch (e) {
    console.error("Error fetching project for metadata:", e);
    const live = await findProjectAnyLocale(slug, locale);
    if (live) {
      const h1 = live.title;
      const m = cmsSeo((live as { seo?: Record<string, unknown> }).seo);
      return projectMeta(path, locale, buildTitle(m.metaTitle, h1, slug), buildDescription(m.metaDescription || live.results, h1), m.ogImageUrl || live.image, m, live.canonicalSlug, live.slugs);
    }

    return projectMeta(path, locale, fallbackTitle, fallbackTitle);
  }
}

export default async function Page({ params }: Props) {
  const { slug: rawSlug, locale: raw } = await params;
  const slug = decodeSlug(rawSlug);
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  let name = "";
  let schema: Record<string, unknown>[] | undefined;
  const initialData = await projectDetailWithFallback(slug, locale);

  if (initialData?.status === "ok") {
    const project = initialData.data.project;
    name = cleanHeadline(project.title, slug);
    const facts = projectFacts(project);
    const blocks: Record<string, unknown>[] = [{
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name,
      description: buildDescription(project.results, name),
      creator: { "@type": "Organization", name: PRODUCED_BY },
      image: project.image ? absoluteUrl(project.image) : undefined,
      // The same facts the page shows in its facts box.
      ...(facts
        ? {
            producer: { "@type": "Organization", name: PRODUCED_BY },
            dateCreated: facts.year,
            locationCreated: { "@type": "Place", name: facts.location },
          }
        : {}),
    }];
    // The main film. A YouTube link is described by its embed and watch URLs;
    // a direct file (the field's older use) by its own address.
    const filmId = youTubeIds(project.video)[0];
    const file = videoFile(project.video);
    if (filmId || file) {
      const still = project.image ? absoluteUrl(project.image) : absoluteUrl("/images/on-ground-production-giza.jpg");
      blocks.push({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name,
        description: buildDescription(project.results, name),
        thumbnailUrl: filmId ? [still, youTubeThumbnail(filmId)] : [still],
        uploadDate: project.updatedAt ?? "2026-01-01T00:00:00.000Z",
        ...(filmId
          ? { embedUrl: youTubeEmbedUrl(filmId), url: youTubeWatchUrl(filmId) }
          : { contentUrl: absoluteUrl(file as string) }),
      });
    }
    schema = blocks;
  }

  if (initialData?.status === "notFound") notFound();

  const crumbs = breadcrumbSchema([
    { name: "Work", path: localizedPath("/work", locale) },
    ...(name ? [{ name, path: localizedPath(`/work/${slug}`, locale) }] : []),
  ]);

  return <>
    <StructuredData data={schema ? [...schema, crumbs] : [crumbs]} />
    <ProjectDetail slug={slug} initialData={initialData} initialLocale={locale} />
  </>;
}
