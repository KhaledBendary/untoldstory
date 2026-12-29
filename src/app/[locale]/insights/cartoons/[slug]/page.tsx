import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CartoonDetail from "@/components/pages/CartoonDetail";
import StructuredData from "@/components/StructuredData";
import { cartoonsMeta } from "@/data/cartoon-meta";
import {
  CARTOONS, CARTOONS_PATH, cartoonName, cartoonPath, cartoonScene, cartoonStory, findCartoon, isIndexableCartoon,
} from "@/data/cartoons";
import { DEFAULT_LOCALE, isLocale, localizedPath, PRERENDER_LOCALES } from "@/lib/i18n";
import { breadcrumbSchema, pageSeo } from "@/lib/seo";

type Props = { params: Promise<{ locale: string; slug: string }> };

/** Only the cartoons in src/data/cartoons.ts exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return PRERENDER_LOCALES.flatMap((locale) => CARTOONS.map(({ slug }) => ({ locale, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const cartoon = findCartoon(slug);
  if (!cartoon) return {};
  const name = cartoonName(cartoon, locale);
  const meta = pageSeo({
    path: cartoonPath(cartoon),
    locale,
    title: `${name} | The Untold Story`,
    description: cartoonStory(cartoon, locale) ?? cartoonsMeta(locale).about(name),
    image: cartoonScene(cartoon),
    type: "article",
  });
  // A name and a few pictures are too little for a search result. Writing the
  // cartoon's story in src/data/cartoons.ts opens the page to search engines.
  return isIndexableCartoon(cartoon) ? meta : { ...meta, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const cartoon = findCartoon(slug);
  if (!cartoon) notFound();

  return (
    <>
      <StructuredData
        data={breadcrumbSchema([
          { name: "Insights", path: localizedPath("/insights", locale) },
          { name: cartoonsMeta(locale).title.split(" | ")[0], path: localizedPath(CARTOONS_PATH, locale) },
          { name: cartoonName(cartoon, locale), path: localizedPath(cartoonPath(cartoon), locale) },
        ])}
      />
      <CartoonDetail slug={cartoon.slug} />
    </>
  );
}
