/**
 * The cartoons shown at /insights/cartoons, in the owner's order.
 *
 * Names are written exactly as the owner gave them (29 Dec 2026). The Arabic
 * name is the title on the poster itself.
 *
 * Optional fields appear on the cartoon's page only when they are filled in, so
 * a page never shows an empty label. To complete a cartoon, add its film link
 * and facts here. A page without a story is kept out of search engines and the
 * sitemap (see `isIndexableCartoon`), because a name and a few pictures are not
 * enough for a page of its own there; writing the story opens it.
 */

import { CARTOONS_PATH } from "@/lib/cartoons-path";

export { CARTOONS_PATH };

export interface Cartoon {
  slug: string;
  name: string;
  nameAr: string;
  /** Two main colours of the poster, deepened for the black page. */
  glow: readonly [string, string];
  /** Start of the file names in /public/images/cartoons. */
  file: string;
  posterAlt: string;
  frameAlts: readonly [string, string, string];
  /** YouTube link. */
  film?: string;
  client?: string;
  year?: string;
  length?: string;
  /** English keys, translated in src/data/ui-translations.json. */
  style?: string;
  role?: string;
  language?: string;
  /** Two or three sentences per language; English is the fallback. */
  story?: Partial<Record<string, string>>;
}

export const CARTOONS: readonly Cartoon[] = [
  {
    slug: "al-sadeq-w-el-seddeq",
    name: "AL SADEQ W EL SEDDEQ",
    nameAr: "الصادق والصديق",
    glow: ["#2F8FD0", "#C8943A"],
    file: "al-sadeq-w-el-seddeq",
    posterAlt: "Poster of the cartoon Al Sadeq W El Seddeq: a grey wolf cub looks up into a beam of light inside a stone well",
    frameAlts: ["The wolf cub looking up", "The Arabic title in gold letters", "The wolf cub's paws on the rock"],
  },
  {
    slug: "sulaymans-ring",
    name: "Sulayman's Ring",
    nameAr: "خاتم سليمان",
    glow: ["#5B78D6", "#C4673F"],
    file: "sulaymans-ring",
    posterAlt: "Poster of the cartoon Sulayman's Ring: a boy in a hat reaches for a glowing ring, with a king, a queen and a blue genie behind him",
    frameAlts: ["The blue genie", "The boy in the hat", "The ring"],
  },
  {
    slug: "rasol-allah-pbuh",
    name: "RASOL ALLAH-PBUH-",
    nameAr: "إنه رسول الله ﷺ",
    glow: ["#CF8238", "#2192BC"],
    file: "rasol-allah-pbuh",
    posterAlt: "Poster of the cartoon Rasol Allah (PBUH): three men of an old desert town at sunset, under the Arabic title",
    frameAlts: ["A man of the town in a turban and a blue shawl", "A man of the town in a green robe", "A mud-brick arch and palm leaves"],
  },
  {
    slug: "noah-and-nour",
    name: "NOAH AND NOUR",
    nameAr: "نوح ونور",
    glow: ["#D06A3C", "#3B85D0"],
    file: "noah-and-nour",
    posterAlt: "Poster of the cartoon Noah and Nour: three children and a smiling older man in a bright classroom",
    frameAlts: ["The smiling older man", "The girl with red hair", "The boy with purple glasses"],
  },
  {
    slug: "moses",
    name: "MOSES",
    nameAr: "موسى",
    glow: ["#C8683C", "#6F72D2"],
    file: "moses",
    posterAlt: "Poster of the cartoon Moses: a man with a staff, seen from behind, faces Pharaoh as the sea parts",
    frameAlts: ["Pharaoh", "The temple and the pyramid", "The crowd crossing between the waves"],
  },
];

const image = (cartoon: Cartoon, part: string) => `/images/cartoons/${cartoon.file}-cartoon-${part}-the-untold-story.webp`;

export const cartoonPoster = (cartoon: Cartoon) => image(cartoon, "poster");
export const cartoonScene = (cartoon: Cartoon) => image(cartoon, "scene");
export const cartoonFrame = (cartoon: Cartoon, index: number) => image(cartoon, `frame-${index + 1}`);

export const cartoonPath = (cartoon: Cartoon) => `${CARTOONS_PATH}/${cartoon.slug}`;

export const cartoonName = (cartoon: Cartoon, locale: string) => (locale === "ar" ? cartoon.nameAr : cartoon.name);

export const cartoonStory = (cartoon: Cartoon, locale: string) => cartoon.story?.[locale] ?? cartoon.story?.en;

export const isIndexableCartoon = (cartoon: Cartoon) => Boolean(cartoon.story?.en);

export const findCartoon = (slug: string) => CARTOONS.find((cartoon) => cartoon.slug === slug);

/*
 * A light that blends into the page: the curve starts and ends flat, so there
 * is no ring or edge where it stops.
 */
const FALLOFF = [1, 0.96, 0.853, 0.69, 0.5, 0.31, 0.147, 0.038, 0];

export function softLight(hex: string, strength: number): string {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  const rgb = `${channel(1)}, ${channel(3)}, ${channel(5)}`;
  const stops = FALLOFF.map((value, i) => `rgba(${rgb}, ${(strength * value).toFixed(3)}) ${i * 12.5}%`);
  return `radial-gradient(closest-side, ${stops.join(", ")})`;
}
