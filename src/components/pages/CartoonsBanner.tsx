"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import Link from "@/components/LocaleLink";
import { Reveal } from "../Reveal";
import { CARTOONS, CARTOONS_PATH, cartoonPoster, softLight } from "@/data/cartoons";
import { useLanguage } from "../LanguageContext";
import styles from "./Cartoons.module.css";

/** Left, middle and right poster, as they stand in the showreel. */
const SHOWN = ["al-sadeq-w-el-seddeq", "sulaymans-ring", "noah-and-nour"].flatMap(
  (slug) => CARTOONS.filter((cartoon) => cartoon.slug === slug),
);

/** The entrance to the cartoons, on the Insights page. */
export default function CartoonsBanner() {
  const { t } = useLanguage();

  return (
    <section className="px-5 md:px-10 pb-14 md:pb-20">
      <Reveal>
        <Link href={CARTOONS_PATH} className={`group block rounded-[28px] md:rounded-[40px] ${styles.banner}`}>
          <span className={`${styles.glow} ${styles.bannerGlowStart}`} aria-hidden="true" style={{ background: softLight(SHOWN[0].glow[0], 0.5) }} />
          <span className={`${styles.glow} ${styles.bannerGlowEnd}`} aria-hidden="true" style={{ background: softLight(SHOWN[1].glow[1], 0.5) }} />
          <span className="relative z-[1] flex flex-col justify-center p-8 md:p-12">
            <span className="font-display heading-ar-spacious block text-balance text-[30px] font-black uppercase leading-none tracking-[-0.02em] md:text-[clamp(30px,3.4vw,52px)]">
              {t("Cartoons & Animation")}
            </span>
            <span className="mt-6 inline-flex items-center gap-2 font-mono2 text-[11px] uppercase tracking-[0.25em]">
              {t("See the cartoons")}
              <ArrowUpRight className="h-4 w-4 transition-transform duration-500 group-hover:rotate-45 rtl:-scale-x-100" aria-hidden="true" />
            </span>
          </span>
          <span className={styles.bannerPosters} aria-hidden="true">
            {SHOWN.map((cartoon, i) => (
              <span key={cartoon.slug} className={i === 1 ? styles.bannerMiddle : styles.bannerSide}>
                <Image src={cartoonPoster(cartoon)} alt="" fill sizes="190px" className="object-cover" />
              </span>
            ))}
          </span>
        </Link>
      </Reveal>
    </section>
  );
}
