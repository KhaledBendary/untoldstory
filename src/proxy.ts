import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n";
import { legacyDestination } from "@/lib/legacy-redirects";
import { GONE_HTML, isGonePath } from "@/lib/gone-pages";
import { IS_TEST_SITE } from "@/lib/test-site";

/**
 * Renamed from middleware.ts for Next 16, which deprecated that file
 * convention and warns on every build. The exported function has to match the
 * filename, so `middleware` became `proxy`; nothing else about the behaviour
 * changes — same matcher, same redirects, same locale routing.
 */
/** Header the root layout reads to set <html lang> and dir on the server. */
export const LOCALE_HEADER = "x-site-locale";

const PRODUCTION_HOST = "globaluntoldstory.com";
const WWW_HOST = `www.${PRODUCTION_HOST}`;
const WP_QUERY_KEYS = ["page_id", "p", "attachment_id", "cat", "tag", "paged"];

function hostname(host: string | null) {
  return (host || "").split(":")[0].toLowerCase();
}

function isProductionHost(host: string | null) {
  const name = hostname(host);
  return name === PRODUCTION_HOST || name === WWW_HOST || name === "localhost";
}

function repairMojibake(pathname: string): string | null {
  try {
    const decoded = decodeURIComponent(pathname);
    if (/[\u00C0-\u00DF][\u0080-\u00BF]|[\u00E0-\u00EF][\u0080-\u00BF]{2}/.test(decoded)) {
      const fixed = Buffer.from(decoded, "binary").toString("utf8");
      if (fixed && fixed !== decoded && !fixed.includes("\uFFFD")) {
        return fixed;
      }
    }
  } catch {}
  return null;
}

function markNonProduction(response: NextResponse, request: NextRequest) {
  if (!isProductionHost(request.headers.get("host"))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export function proxy(request: NextRequest) {
  const host = hostname(request.headers.get("host"));
  const { pathname } = request.nextUrl;
  const params = request.nextUrl.searchParams;

  const repaired = repairMojibake(pathname);
  if (repaired && repaired !== pathname) {
    const destinationHost = host === WWW_HOST ? PRODUCTION_HOST : request.headers.get("host") || PRODUCTION_HOST;
    const scheme = destinationHost.startsWith("localhost") ? "http" : "https";
    return markNonProduction(
      NextResponse.redirect(`${scheme}://${destinationHost}${encodeURI(repaired)}${request.nextUrl.search}`, 301),
      request,
    );
  }

  const dropWww = host === WWW_HOST;
  const trailingSlash = pathname.length > 1 && pathname.endsWith("/");
  const stripped = trailingSlash ? pathname.slice(0, -1) : pathname;
  const legacy = legacyDestination(stripped);
  const stripWpQuery = WP_QUERY_KEYS.some((key) => params.has(key));
  const indexPhp = stripped === "/index.php" || stripped === "/index.html";

  if (dropWww || legacy || trailingSlash || stripWpQuery || indexPhp) {
    const url = new URL(request.url);
    if (dropWww) {
      url.hostname = PRODUCTION_HOST;
      url.protocol = "https:";
      url.port = "";
    }
    url.pathname = legacy || (indexPhp ? "/" : stripped);
    if (stripWpQuery) {
      for (const key of WP_QUERY_KEYS) url.searchParams.delete(key);
      if (url.pathname === "/index.php" || url.pathname === "/index.html") url.pathname = "/";
    }

    /*
     * Build the Location header from the parts rather than handing the URL
     * object to NextResponse.redirect.
     *
     * Assigning `url.pathname = "/ar"` on a cloned NextURL did not stick: the
     * response still carried `Location: /ar/`, so every trailing-slash URL
     * redirected to itself. Browsers gave up after eight hops and Search
     * Console reported them as redirect errors — /about/, /services/, /ar/ and
     * every other path a person might type with a slash on the end.
     */
    const target = `${url.pathname}${url.search}`;
    let isSamePath = target === `${pathname}${request.nextUrl.search}`;
    if (!isSamePath) {
      try {
        isSamePath = decodeURIComponent(url.pathname).normalize("NFC") === decodeURIComponent(pathname).normalize("NFC");
      } catch {}
    }
    if (isSamePath) {
      // Nothing actually changes — serve the page instead of looping.
      return markNonProduction(NextResponse.next(), request);
    }

    // Absolute: NextResponse rejects a bare path with ERR_INVALID_URL, and the
    // Location header is well-formed either way.
    const destinationHost = dropWww ? PRODUCTION_HOST : request.headers.get("host") || PRODUCTION_HOST;
    const scheme = destinationHost.startsWith("localhost") ? "http" : "https";
    return markNonProduction(
      NextResponse.redirect(`${scheme}://${destinationHost}${target}`, 301),
      request,
    );
  }

  // Removed for good (the old built-in projects): 410 so search engines drop them.
  if (isGonePath(pathname)) {
    return markNonProduction(
      new NextResponse(GONE_HTML, {
        status: 410,
        headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" },
      }),
      request,
    );
  }

  const [, first, ...rest] = pathname.split("/");

  // The dashboard is not a locale. Let /admin through untouched, or the
  // locale rewrite below would send it to /en/admin and 404 it.
  if (first === "admin") {
    if (IS_TEST_SITE) {
      return markNonProduction(
        new NextResponse("The dashboard is closed on the test version. Edit articles on globaluntoldstory.com/admin.", { status: 403 }),
        request,
      );
    }
    return markNonProduction(NextResponse.next(), request);
  }

  // /en/services is a duplicate of /services — send it to the canonical form.
  if (first === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = `/${rest.join("/")}` || "/";
    return markNonProduction(NextResponse.redirect(url, 308), request);
  }

  if (isLocale(first)) {
    const headers = new Headers(request.headers);
    headers.set(LOCALE_HEADER, first);
    return markNonProduction(NextResponse.next({ request: { headers } }), request);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, DEFAULT_LOCALE);
  return markNonProduction(NextResponse.rewrite(url, { request: { headers } }), request);
}

export const config = {
  matcher: [
    /*
     * Run on WordPress leftovers (.php, .html, wp-sitemap.xml) so they 301
     * instead of matching [locale] and serving a duplicate homepage.
     * Skip real static assets only.
     *
     * Every asset extension has to be listed here: anything missing gets the
     * locale rewrite and 404s. `webmanifest` was, so /site.webmanifest — which
     * exists in public/ and is referenced from the layout — was unreachable.
     *
     * `xml` is deliberately NOT in that extension list. It was, so middleware
     * never saw /sitemap_index.xml or /wp-sitemap.xml and their redirect rules
     * were dead — the first line of this comment claimed they ran while the
     * pattern excluded them. Our own sitemaps and feed are named explicitly
     * instead, so they stay untouched and every other .xml reaches the redirect
     * table.
     */
    "/((?!_next/|api/|images/|favicon|robots.txt|sitemap.xml|sitemap-[a-z]{2}.xml|feed.xml|.*\\.(?:ico|png|jpe?g|gif|webp|svg|avif|woff2?|ttf|eot|css|js|map|mp4|webm|txt|json|pdf|webmanifest|ics|mp3|wav|zip)$).*)",
  ],
};
