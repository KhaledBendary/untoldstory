"use client";

import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "@/components/LocaleLink";
import { CARTOONS, cartoonName, cartoonPath, cartoonPoster, softLight } from "@/data/cartoons";
import { useLanguage } from "../LanguageContext";
import styles from "./Cartoons.module.css";

/** Where the poster's two lights sit for each cartoon: always in opposite corners. */
const CORNERS = [
  [["3vw", "14svh"], ["97vw", "76svh"]],
  [["97vw", "14svh"], ["3vw", "76svh"]],
  [["3vw", "76svh"], ["97vw", "14svh"]],
  [["97vw", "76svh"], ["3vw", "14svh"]],
] as const;

const COUNT = CARTOONS.length;
const CORNER_LIGHT = 0.6;
const POSTER_LIGHT = 0.42;
const SIDE_SCALE = 0.62;
const SWIPE_PX = 44;

/*
 * How many posters are kept on each side of the middle. The posters stand on an
 * endless row, so one that leaves on the left never crosses the page to come
 * back on the right; the ones past the first on each side are invisible.
 */
const REACH = Math.floor(COUNT / 2) + 1;
const SLOTS = Array.from({ length: REACH * 2 + 1 }, (_, i) => i - REACH);

const wrap = (position: number) => ((position % COUNT) + COUNT) % COUNT;

/** How far a cartoon is from the middle, going the short way round. */
function distance(index: number, at: number) {
  const d = wrap(index - at);
  return d > COUNT / 2 ? d - COUNT : d;
}

export default function Cartoons() {
  const { locale, dir, t } = useLanguage();
  // Counts on past the last cartoon and below the first; `at` is the cartoon shown.
  const [position, setPosition] = useState(0);
  const at = wrap(position);
  const touch = useRef<{ x: number; y: number } | null>(null);
  // Arabic reads from the right, so there the next cartoon waits on the left.
  const forward = dir === "rtl" ? -1 : 1;

  const move = useCallback((step: number) => setPosition((current) => current + step), []);

  // Coming back from a cartoon's page (/insights/cartoons#moses) opens on it.
  useEffect(() => {
    const index = CARTOONS.findIndex((cartoon) => cartoon.slug === window.location.hash.slice(1));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (index > 0) setPosition(index);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (document.body.style.overflow === "hidden") return; // the menu is open
      move(event.key === "ArrowRight" ? forward : -forward);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [forward, move]);

  const onTouchStart = (event: TouchEvent) => {
    touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    move(dx < 0 ? forward : -forward);
  };

  const previousLabel = t("Previous cartoon");
  const nextLabel = t("Next cartoon");

  return (
    <section className={styles.reel} aria-roledescription="carousel" aria-label={t("Cartoons & Animation")}>
      <div className={styles.lights} aria-hidden="true">
        {[0, 1].map((light) => (
          <div
            key={light}
            className={styles.light}
            style={{ transform: `translate(${CORNERS[at % CORNERS.length][light][0]}, ${CORNERS[at % CORNERS.length][light][1]})` }}
          >
            {CARTOONS.map((cartoon, i) => (
              <span
                key={cartoon.slug}
                className={`${styles.colour} ${i === at ? styles.colourOn : ""}`}
                style={{ background: softLight(cartoon.glow[light], CORNER_LIGHT) }}
              />
            ))}
          </div>
        ))}
        <div className={styles.halo}>
          {CARTOONS.map((cartoon, i) => (
            <span
              key={cartoon.slug}
              className={`${styles.colour} ${i === at ? styles.colourOn : ""}`}
              style={{ background: softLight(cartoon.glow[0], POSTER_LIGHT) }}
            />
          ))}
        </div>
      </div>

      <div className={styles.heading}>
        <h1 className="font-mono2 text-[11px] font-medium leading-[1.3] tracking-[0.12em] uppercase text-white/70 md:text-[12px] md:tracking-[0.26em]">
          ( {t("Cartoons & Animation")} )
        </h1>
        <div className={styles.names}>
          {CARTOONS.map((cartoon, i) => {
            const d = distance(i, at);
            return (
              <h2
                key={cartoon.slug}
                aria-hidden={i !== at}
                className={`font-display font-black uppercase tracking-[-0.02em] ${styles.name} ${i === at ? styles.nameOn : ""} ${locale === "ar" ? styles.nameAr : ""}`}
                style={{ transform: `translateX(${Math.sign(d) * forward * 60}px)` }}
              >
                {cartoonName(cartoon, locale)}
              </h2>
            );
          })}
        </div>
        <p className="sr-only" aria-live="polite">{cartoonName(CARTOONS[at], locale)}</p>
      </div>

      <div className={styles.stage} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {SLOTS.map((d) => {
          const cartoon = CARTOONS[wrap(position + d)];
          const middle = d === 0;
          const side = Math.abs(d) === 1;
          const shift = (side || middle ? d : d * 0.8) * forward;
          return (
            <Link
              key={position + d}
              href={cartoonPath(cartoon)}
              draggable={false}
              aria-label={cartoonName(cartoon, locale)}
              aria-current={middle ? "true" : undefined}
              aria-hidden={middle || side ? undefined : true}
              tabIndex={middle || side ? 0 : -1}
              onClick={(event) => {
                // A side poster comes to the middle first; opening it in a new tab still works.
                if (middle || event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                move(d);
              }}
              className={`${styles.card} ${middle ? styles.cardOn : ""}`}
              style={{
                transform: `translateX(calc(var(--offset) * ${shift})) scale(${middle ? 1 : side ? SIDE_SCALE : 0.45})`,
                opacity: middle ? 1 : side ? 0.72 : 0,
                zIndex: middle ? 10 : side ? 5 : 1,
                pointerEvents: middle || side ? "auto" : "none",
              }}
            >
              <Image
                src={cartoonPoster(cartoon)}
                alt={locale === "en" ? cartoon.posterAlt : cartoonName(cartoon, locale)}
                fill
                priority={position + d === 0}
                loading={position + d === 0 ? undefined : "eager"}
                draggable={false}
                sizes="(max-width: 767px) 74vw, (max-height: 760px) 300px, (max-height: 960px) 400px, 540px"
                className="object-cover"
              />
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => move(-forward)}
          aria-label={forward === 1 ? previousLabel : nextLabel}
          className={`${styles.arrow} ${styles.arrowLeft}`}
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => move(forward)}
          aria-label={forward === 1 ? nextLabel : previousLabel}
          className={`${styles.arrow} ${styles.arrowRight}`}
        >
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className={styles.dots}>
        {CARTOONS.map((cartoon, i) => (
          <button
            key={cartoon.slug}
            type="button"
            onClick={() => move(distance(i, at))}
            aria-label={cartoonName(cartoon, locale)}
            aria-current={i === at ? "true" : undefined}
            className={`${styles.dot} ${i === at ? styles.dotOn : ""}`}
          >
            <span />
          </button>
        ))}
      </div>
    </section>
  );
}
