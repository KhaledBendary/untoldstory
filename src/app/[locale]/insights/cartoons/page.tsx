import type { Metadata } from "next";
import Cartoons from "@/components/pages/Cartoons";
import StructuredData from "@/components/StructuredData";
import { cartoonsMeta } from "@/data/cartoon-meta";
import { CARTOONS, CARTOONS_PATH, cartoonName, cartoonPath, cartoonPoster } from "@/data/cartoons";
import { applySeoOverrides } from "@/data/seo-overrides";
import { DEFAULT_LOCALE, isLocale, LOCALE_TAGS, localizedPath } from "@/lib/i18n";
import { absoluteUrl, breadcrumbSchema, pageSeo } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { title, description } = cartoonsMeta(locale);
  return applySeoOverrides(CARTOONS_PATH, pageSeo({ path: CARTOONS_PATH, locale, title, description }), locale);
}

export default async function Page({ params }: Props) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const { title, description } = cartoonsMeta(locale);
  const name = title.split(" | ")[0];
  const url = absoluteUrl(localizedPath(CARTOONS_PATH, locale));

  return (
    <>
      <StructuredData
        data={[
          breadcrumbSchema([
            { name: "Insights", path: localizedPath("/insights", locale) },
            { name, path: localizedPath(CARTOONS_PATH, locale) },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name,
            description,
            url,
            inLanguage: LOCALE_TAGS[locale],
            mainEntity: {
              "@type": "ItemList",
              itemListElement: CARTOONS.map((cartoon, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: cartoonName(cartoon, locale),
                url: absoluteUrl(localizedPath(cartoonPath(cartoon), locale)),
                image: absoluteUrl(cartoonPoster(cartoon)),
              })),
            },
          },
        ]}
      />
      <Cartoons />
    </>
  );
}
