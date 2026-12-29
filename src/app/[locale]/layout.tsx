import "@/lib/db/register"; // server-only: publishes the DB content-source for api.ts
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import "../globals.css";
import { Alexandria, Archivo, Inter, JetBrains_Mono } from "next/font/google";
import SiteShell from "@/components/SiteShell";
import Tracker from "@/components/Tracker";
import StructuredData from "@/components/StructuredData";
import { DEFAULT_LOCALE, PRERENDER_LOCALES, LOCALE_TAGS, OG_LOCALES, isLocale, localeDir, INDEXABLE_LOCALES, isIndexableLocale } from "@/lib/i18n";
import { getCommandCenterSchemas } from "@/data/seo-command-schema";
import { getShellData } from "@/lib/page-data";
import { BRAND, BRAND_ALT, DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";
import { getGeoSettings } from "@/lib/seo/geo-store";
import { organizationSchema, officeSchemas, geoMeta } from "@/lib/seo/geo";
import { pageMeta } from "@/data/page-meta";
import { IS_TEST_SITE } from "@/lib/test-site";

/**
 * Self-hosted through next/font rather than a <link> to fonts.googleapis.com.
 * The stylesheet request was render-blocking on every page, and the browser
 * had to reach a second origin before any text could paint.
 */
const alexandria = Alexandria({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600", "700", "800"], variable: "--font-alexandria", display: "swap" });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-jetbrains", display: "swap" });

const fontClass = [alexandria.variable, archivo.variable, inter.variable, jetbrains.variable].join(" ");

const siteUrl = SITE_URL;
/*
 * No GA4 measurement id here any more — G-G38ZL9GYXF is configured inside the
 * GTM container instead.
 *
 * Worth carrying over the lesson that id cost: it was G-CV7T8W6SDJ for two
 * days after the migration, a valid-looking id belonging to a different
 * property. Google accepts any id without checking it, so the tag fired, the
 * network showed a clean /g/collect, and the property read zero. Whatever id
 * the container holds, verify it against Admin → Data Streams — not against
 * whether the request succeeds.
 */

/**
 * Meta Pixel. Overridable per environment so a preview deployment can point at
 * a test pixel — or set it empty to switch tracking off without a code change.
 * A pixel id is public by design; it ships in the page on every site using one.
 */
const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_ID ?? "780471777947136";

/**
 * Google Tag Manager. GA4 is configured inside this container, not here.
 *
 * The measurement id used to be hardcoded in a gtag.js snippet on this page.
 * That means the site now measures nothing unless GTM-TJ66KW2R actually holds
 * a GA4 tag for G-G38ZL9GYXF — the container is the only thing standing
 * between a visit and the property.
 */
const GTM_CONTAINER_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-TJ66KW2R";

/**
 * Which deployment this is, on the dataLayer before the container loads.
 *
 * Both tags used to fire wherever the page was served, so every preview
 * deployment on *.vercel.app and every `next dev` session was recorded as live
 * traffic — the people building the site mixed into the numbers the ads are
 * judged on. That was fixed by refusing to configure GA4 off the production
 * host, and configuring GA4 is now GTM's job, so the guard has to move with
 * it: this publishes the environment and a trigger condition in the container
 * keeps preview traffic out. Without that condition the pollution comes back.
 */
const ANALYTICS_HOST = new URL(SITE_URL).hostname;

export async function generateMetadata({
  params,
}: {
  params?: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const raw = (await params)?.locale;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const home = pageMeta("home", locale);
  const others = INDEXABLE_LOCALES.filter((code) => code !== locale).map((code) => OG_LOCALES[code]);

  return {
    metadataBase: new URL(siteUrl),
    title: { default: home.title, template: "%s" },
    description: home.description,
    /*
     * No `keywords`. Google stopped using the meta keywords tag for ranking in
     * 2009 and says so plainly; Bing treats stuffing it as a negative signal.
     * All it did here was publish the exact phrase list this site competes on,
     * in English, on every page including the Arabic and Russian ones.
     */
    authors: [{ name: BRAND }],
    creator: BRAND,
    publisher: BRAND,
    robots: isIndexableLocale(locale)
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: true, googleBot: { index: false, follow: true } },
    verification: {
      google: "9bgQyGP_WoXpY61HhzlvjYaaRM586odUzrLq4u_eawE",
    },
    icons: { icon: "/images/favicon.png", apple: "/images/favicon.png", shortcut: "/images/favicon.png" },
    manifest: "/site.webmanifest",
    openGraph: {
      type: "website",
      siteName: BRAND,
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: `${BRAND} logo` }],
      locale: OG_LOCALES[locale],
      alternateLocale: others,
    },
    twitter: { card: "summary_large_image" },
    // Geo-targeting meta for local search — from the primary office in settings.
    other: geoMeta(await getGeoSettings()),
  };
}

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  // Google reads the site name from here. "The Untold Story" is the name;
  // the domain's "Global Untold Story" is listed as the other name it goes by.
  name: BRAND,
  alternateName: [BRAND_ALT],
  url: `${siteUrl}/`,
  publisher: { "@id": `${siteUrl}/#organization` },
  inLanguage: [...INDEXABLE_LOCALES],
};

/*
 * Every locale is built, so an unrecognised one is a 404 rather than something
 * to render. The proxy already rewrites a non-locale first segment to /en, so
 * this segment only ever sees real locales — this closes the path that does not
 * go through it.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return PRERENDER_LOCALES.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params?: Promise<{ locale: string }> }>) {
  // The locale comes from the route segment, so <html lang>/<dir> are correct
  // in the static HTML — no headers() call, which would force every page to
  // render on demand and give up static generation entirely.
  //
  // `params` is optional on purpose: Next renders the not-found boundary
  // without them, and destructuring an absent promise threw here — which is
  // why every 404 shipped an empty Suspense shell instead of a page.
  const raw = (await params)?.locale;
  // Unknown first segments used to render the English homepage (e.g. /index.php
  // matching [locale]). 404 unless middleware already redirected them.
  if (raw && !isLocale(raw)) notFound();
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const [shell, geo] = await Promise.all([getShellData(locale), getGeoSettings()]);

return (
  <html
    lang={LOCALE_TAGS[locale]}
    dir={localeDir(locale)}
    className={fontClass}
    suppressHydrationWarning
  >
    {/*
      * Consent defaults, inlined in <head> so they run before anything else.
      *
      * next/script's beforeInteractive was not early enough — the gtag tag
      * still appeared first in the document. Consent Mode only holds if the
      * denial is on the dataLayer before gtag initialises; set after, the
      * first page_view has already gone.
      *
      * Denied to begin with, then granted from localStorage for anyone who
      * already agreed — and granted outright outside the regions that require
      * asking, so this does not quietly stop measuring Egypt and the Gulf.
      */}
    <head>
      <script dangerouslySetInnerHTML={{ __html: `window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
            wait_for_update: 500
          });
          try {
            var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
            // Plain string tests, not a regex. This was a regex literal, and a
            // backslash inside a template literal is an escape: the emitted
            // script read /^(Europe|Atlantic/ and threw SyntaxError, so the
            // whole block died — consent defaults were never set and the
            // banner's answer was never applied.
            var EEA_ISLANDS = ['Atlantic/Canary','Atlantic/Madeira','Atlantic/Azores','Atlantic/Faroe','Atlantic/Reykjavik'];
            var mustAsk = tz.indexOf('Europe/') === 0 || EEA_ISLANDS.indexOf(tz) !== -1;
            var stored = JSON.parse(localStorage.getItem('gus_consent') || 'null');
            var ok = (stored && stored.version === 1 && stored.choice === 'granted') || !mustAsk;
            if (ok) {
              gtag('consent', 'update', {
                analytics_storage: 'granted',
                ad_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted'
              });
            }
          } catch (e) {}` }} />

      {/*
        * The container, inline and directly after the consent defaults above.
        * Consent Mode only holds if the denial is already on the dataLayer
        * when the container initialises; next/script's beforeInteractive was
        * not early enough for the tag it replaced, and it would not be early
        * enough for this one either.
        *
        * Loaded on the production host only. Before Tag Manager, GA4 refused
        * to configure anywhere else, which is what stopped preview deployments
        * and local dev being counted as live traffic. Doing the same thing
        * with a trigger condition inside the container would be the tidier
        * home for it — `environment` is pushed below for exactly that — but
        * this way the protection does not depend on a setting no one can see
        * from the code.
        *
        * The cost is real: no tag in this container fires on a preview URL, so
        * a new tag cannot be exercised there. Drop the isProduction check to
        * test one, or move the condition into the container and drop it for
        * good.
        */}
      <script dangerouslySetInnerHTML={{ __html: `window.dataLayer = window.dataLayer || [];
          var isProduction = location.hostname === '${ANALYTICS_HOST}';
          window.dataLayer.push({ environment: isProduction ? 'production' : 'preview' });
          if (isProduction) {
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_CONTAINER_ID}');
          }` }} />
      {/* RSS auto-discovery for feed readers and aggregators. */}
      <link rel="alternate" type="application/rss+xml" title={`${BRAND} — ${({ de: 'Einblicke', es: 'Artículos', it: 'Approfondimenti', pt: 'Artigos', ru: 'Статьи', tr: 'Makaleler', pl: 'Artykuły', zh: '洞察', ja: 'インサイト', ko: '인사이트', sw: 'Makala' } as Record<string, string>)[locale] || 'Insights'}`} href="/feed.xml" />
    </head>
    <body suppressHydrationWarning>

      {/* The container's no-JavaScript fallback, first thing in the body. */}
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="Google Tag Manager"
        />
      </noscript>

      {FB_PIXEL_ID ? (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window,document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              if (location.hostname === '${ANALYTICS_HOST}') {
                fbq('init', '${FB_PIXEL_ID}');
                fbq('track', 'PageView');
              }
            `}
          </Script>
          {/* Keeps the pixel working for visitors who block scripts. A real
              <img> on purpose: next/image would rewrite the URL through the
              optimizer and the beacon would never reach Meta. */}
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        </>
      ) : null}

      <StructuredData
        data={[
          organizationSchema(geo),
          website,
          ...officeSchemas(geo),
          ...getCommandCenterSchemas(),
        ].filter((x): x is Record<string, unknown> => Boolean(x))}
      />

      <SiteShell shell={shell} locale={locale}>
        {children}
      </SiteShell>

      {/* The test version records no visits, and says what it is on every page. */}
      {IS_TEST_SITE ? (
        <div
          style={{ position: "fixed", insetInlineStart: 12, bottom: 12, zIndex: 300, padding: "8px 14px", borderRadius: 999, background: "#ffd23f", color: "#0a0a0a", font: "600 12px/1 system-ui, sans-serif", pointerEvents: "none" }}
        >
          Test version
        </div>
      ) : (
        <Tracker />
      )}
    </body>
  </html>
);
}
