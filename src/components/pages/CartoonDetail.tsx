"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "@/components/LocaleLink";
import YouTubeFilm from "@/components/YouTubeFilm";
import {
  CARTOONS, CARTOONS_PATH, cartoonFrame, cartoonName, cartoonPath, cartoonPoster, cartoonScene,
  cartoonStory, findCartoon, softLight,
} from "@/data/cartoons";
import { PRODUCED_BY } from "@/data/project-facts";
import { youTubeId } from "@/lib/youtube";
import { useLanguage } from "../LanguageContext";
import styles from "./Cartoons.module.css";

export default function CartoonDetail({ slug }: { slug: string }) {
  const { locale, t } = useLanguage();
  const cartoon = findCartoon(slug);
  if (!cartoon) return null; // the route only builds known cartoons

  const index = CARTOONS.indexOf(cartoon);
  const previous = CARTOONS[(index - 1 + CARTOONS.length) % CARTOONS.length];
  const next = CARTOONS[(index + 1) % CARTOONS.length];
  const name = cartoonName(cartoon, locale);
  const story = cartoonStory(cartoon, locale);
  const film = cartoon.film ? youTubeId(cartoon.film) : null;
  const [first, second] = cartoon.glow;

  // Only what is known: a label with nothing next to it reads as unfinished.
  const facts: [string, string][] = [
    [t("Client"), cartoon.client ?? ""],
    [t("Year"), cartoon.year ?? ""],
    [t("Duration"), cartoon.length ?? ""],
    [t("Style"), cartoon.style ? t(cartoon.style) : ""],
    [t("Our role"), cartoon.role ? t(cartoon.role) : ""],
    [t("Language"), cartoon.language ? t(cartoon.language) : ""],
    [t("Produced by"), PRODUCED_BY],
  ];

  return (
    <article className={styles.page}>
      <div className={styles.lights} aria-hidden="true">
        <span className={styles.glow} style={{ left: "-38%", top: "-22rem", width: "92%", background: softLight(first, 0.6) }} />
        <span className={styles.glow} style={{ right: "-40%", top: "8rem", width: "92%", background: softLight(second, 0.6) }} />
        <span className={styles.glow} style={{ left: "-38%", top: "62rem", width: "84%", background: softLight(second, 0.5) }} />
      </div>

      <div className="relative z-[1] mx-auto max-w-[1160px] px-5 pb-24 pt-28 md:pb-32 md:pt-36">
        <Link
          href={`${CARTOONS_PATH}#${cartoon.slug}`}
          className="inline-flex min-h-11 items-center gap-2.5 font-mono2 text-[11px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 rtl:hidden" aria-hidden="true" />
          <ArrowRight className="hidden h-4 w-4 rtl:block" aria-hidden="true" />
          {t("All cartoons")}
        </Link>

        <div className="mt-3 overflow-hidden rounded-[24px] md:rounded-[40px]">
          {film ? (
            <YouTubeFilm
              id={film}
              title={name}
              playLabel={t("Play the film")}
              labelSeparator={locale === "fr" ? "\u00a0: " : ": "}
              poster={cartoonScene(cartoon)}
              priority
            />
          ) : (
            <div className="relative aspect-video w-full">
              <Image src={cartoonScene(cartoon)} alt={name} fill priority sizes="(max-width: 1160px) 100vw, 1120px" className="object-cover" />
            </div>
          )}
        </div>

        <div className="mt-12 flex flex-col gap-10 md:mt-16 md:flex-row md:items-center md:gap-12">
          <div className="relative mx-auto aspect-[9/16] w-[220px] shrink-0 overflow-hidden rounded-[28px] md:mx-0 md:w-[270px]">
            <Image
              src={cartoonPoster(cartoon)}
              alt={locale === "en" ? cartoon.posterAlt : name}
              fill
              sizes="270px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display heading-ar-spacious text-balance text-[34px] font-black uppercase leading-none tracking-[-0.02em] md:text-[clamp(38px,4.2vw,58px)]">
              {name}
            </h1>
            {story && <p className="mt-6 max-w-[34em] whitespace-pre-line text-[17px] leading-[1.7] text-white/75">{story}</p>}
            <dl className="mt-8 max-w-[34rem] rounded-[28px] bg-white/[0.06] px-6 py-2 md:px-8">
              {facts.filter(([, value]) => value).map(([label, value], i) => (
                <div key={label} className={`grid grid-cols-[2fr_3fr] items-baseline gap-4 py-4 ${i ? "border-t border-white/10" : ""}`}>
                  <dt className="font-mono2 text-[11px] uppercase tracking-[0.16em] text-white/60">{label}</dt>
                  <dd className="text-base font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <h2 className="mt-16 font-display heading-ar-spacious text-2xl font-extrabold uppercase tracking-tight md:mt-20 md:text-3xl">
          {t("Characters & frames")}
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3 md:gap-6">
          {cartoon.frameAlts.map((alt, i) => (
            <div key={alt} className="relative aspect-[4/3] overflow-hidden rounded-[24px] md:rounded-[30px]">
              <Image
                src={cartoonFrame(cartoon, i)}
                alt={locale === "en" ? alt : `${name} ${i + 1}`}
                fill
                sizes="(max-width: 639px) 100vw, 360px"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        <nav aria-label={t("All cartoons")} className="mt-16 grid gap-5 md:mt-20 md:grid-cols-2 md:gap-6">
          {([["Previous cartoon", previous], ["Next cartoon", next]] as const).map(([label, other], i) => (
            <Link
              key={other.slug}
              href={cartoonPath(other)}
              className={`group flex items-center gap-5 rounded-[30px] bg-white/[0.06] p-3.5 transition-colors hover:bg-white/[0.12] ${i ? "md:flex-row-reverse md:text-end" : ""}`}
            >
              <span className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-[18px]">
                <Image src={cartoonPoster(other)} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-col gap-2">
                <span className="font-mono2 text-[11px] uppercase tracking-[0.16em] text-white/60">
                  {label === "Previous cartoon" ? t("Previous cartoon") : t("Next cartoon")}
                </span>
                <span className="font-display text-lg font-black uppercase leading-tight tracking-tight md:text-[22px]">
                  {cartoonName(other, locale)}
                </span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </article>
  );
}
