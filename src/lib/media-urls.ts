/**
 * The old Laravel server (api.globaluntoldstory.com, on Hostinger) still hosted
 * 19 images that the live site shows: the 7 client logos on every page, two
 * project covers, the service photos and a few article images. That hosting is
 * being cancelled, so the same files now ship with the site itself, at the same
 * paths, under public/storage/media/.
 *
 * The content in the database still holds the old full addresses. Rather than
 * rewrite the database, public reads swap each known old address for the local
 * copy. Only files that really are in public/storage/media/ are swapped; any
 * other old address is left exactly as it was.
 */

/** Paths under /storage/media/ that ship in public/storage/media/. */
export const LOCAL_MEDIA = new Set<string>([
  // Client logos (every page)
  "2026/07/1783360008_pepsi-1.png",
  "2026/07/1783360187_mbc.png",
  "2026/07/1783360329_orascom.png",
  "2026/07/1783360372_mercdes-1.png",
  "2026/07/1783360430_13-.png",
  "2026/07/1783360474_zayed-1.png",
  "2026/07/1783360517_rotana.png",
  // Project covers
  "2026/09/1788539386_best-beef-tv-commercial-cover.webp",
  "2026/09/1788716320_clorox-tv-commercial-production-egypt.webp",
  // Articles and services
  "2026/07/1783723158_How_to_Choose_Production_Agency_in_Egypt.png",
  "2026/07/1782935110_on-ground-production-services-egypt-pyramids.webp",
  "2026/07/1782935396_commercial-food-advertising-production-egypt.webp",
  "2026/07/1782935572_documentary-production-egypt-pyramids.webp",
  "2026/07/1782935729_industrial-content-production-egypt.webp",
  "2026/07/1782936193_podcast-production-services.webp",
  "2026/07/1782990178_the-untold-story-film-production-egypt2.webp",
  "frontend/professional-cinema-camera-film-production.webp",
  "frontend/on-ground-production-services-egypt-giza-pyramids.webp",
  "frontend/professional-cinema-camera-equipment-egypt-arri-alexa-mini-lf-film-production-equipment.webp",
]);

const OLD_MEDIA_URL =
  /https?:\/\/api\.globaluntoldstory\.com\/(?:api\/public\/)?storage\/media\/([^\s"'<>()?#\\]+)/g;

function safeDecode(p: string): string {
  try {
    return decodeURI(p);
  } catch {
    return p;
  }
}

/** "https://api.globaluntoldstory.com/storage/media/x.png" → "/storage/media/x.png" when x.png ships locally. */
export function localMediaUrl(text: string): string {
  if (!text.includes("api.globaluntoldstory.com")) return text;
  return text.replace(OLD_MEDIA_URL, (whole, path: string) =>
    LOCAL_MEDIA.has(safeDecode(path)) ? `/storage/media/${path}` : whole,
  );
}

/**
 * Same swap through a whole value: strings, arrays and plain objects are
 * walked; Dates and every other kind of object are returned untouched.
 */
export function localizeMediaUrls<T>(value: T, depth = 0): T {
  if (typeof value === "string") return localMediaUrl(value) as unknown as T;
  if (depth > 40 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((v) => localizeMediaUrls(v, depth + 1)) as unknown as T;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = localizeMediaUrls(v, depth + 1);
  }
  return out as T;
}
