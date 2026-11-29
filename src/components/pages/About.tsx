"use client";

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/LocaleLink';
import { ArrowRight } from 'lucide-react';
import { SplitWords, Reveal } from '../Reveal';
import { fitTitleStyle } from '@/lib/title-fit';
import Marquee from '../Marquee';
import Magnetic from '../Magnetic';
import type { About as AboutType } from '@/types/api';
import { useLanguage } from '../LanguageContext';
import { usePageData } from '@/hooks/usePageData';
import { getAboutData } from '@/lib/page-data';

// The /about API currently returns a single team member with corrupted
// role/bio encoding. These fallback members keep the team section full and
// polished in every language; any members returned by the API are merged in.
const FALLBACK_TEAM_BY_LOCALE: Record<string, TeamMember[]> = {
  en: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'Founder of The Untold Story, working across film, advertising, documentary and live production in Egypt, the Gulf and beyond.' }],
  ar: [{ name: 'خالد البنداري', role: 'الرئيس التنفيذي', slug: 'khaled-bendary', bio: 'مؤسس The Untold Story، ويعمل في الأفلام والإعلانات والأفلام الوثائقية والإنتاج المباشر في مصر والخليج وخارجهما.' }],
  de: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'Gründer von The Untold Story und tätig in Film, Werbung, Dokumentarfilm und Live-Produktion in Ägypten, der Golfregion und darüber hinaus.' }],
  es: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'Fundador de The Untold Story, trabaja en cine, publicidad, documentales y producción en directo en Egipto, el Golfo y otros mercados.' }],
  fr: [{ name: 'Khaled Bendary', role: 'PDG', slug: 'khaled-bendary', bio: 'Fondateur de The Untold Story, il travaille dans le cinéma, la publicité, le documentaire et la production en direct en Égypte, dans le Golfe et au-delà.' }],
  it: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'Fondatore di The Untold Story, lavora nel cinema, nella pubblicità, nei documentari e nelle produzioni dal vivo in Egitto, nel Golfo e oltre.' }],
  pt: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'Fundador da The Untold Story, atua em cinema, publicidade, documentários e produção ao vivo no Egito, no Golfo e em outros mercados.' }],
  tr: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'The Untold Story’nin kurucusu; Mısır, Körfez bölgesi ve ötesinde film, reklam, belgesel ve canlı prodüksiyon alanlarında çalışır.' }],
  ru: [{ name: 'Khaled Bendary', role: 'Генеральный директор', slug: 'khaled-bendary', bio: 'Основатель The Untold Story, работающий в кино, рекламе, документальных фильмах и прямых эфирах в Египте, странах Персидского залива и за их пределами.' }],
  zh: [{ name: 'Khaled Bendary', role: '首席执行官', slug: 'khaled-bendary', bio: 'The Untold Story 创始人，业务涵盖埃及、海湾地区及其他市场的电影、广告、纪录片和现场直播制作。' }],
  ja: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'The Untold Storyの創設者。エジプト、湾岸地域、その先で映画、広告、ドキュメンタリー、ライブ制作に携わっています。' }],
  ko: [{ name: 'Khaled Bendary', role: 'CEO', slug: 'khaled-bendary', bio: 'The Untold Story의 창립자로서 이집트와 걸프 지역을 비롯한 시장에서 영화, 광고, 다큐멘터리 및 라이브 제작을 이끌고 있습니다.' }],
  pl: [{ name: 'Khaled Bendary', role: 'Dyrektor generalny', slug: 'khaled-bendary', bio: 'Założyciel The Untold Story, działający w obszarze filmu, reklamy, dokumentu i produkcji na żywo w Egipcie, krajach Zatoki i poza nimi.' }],
  sw: [{ name: 'Khaled Bendary', role: 'Mkurugenzi Mkuu', slug: 'khaled-bendary', bio: 'Mwanzilishi wa The Untold Story, anayefanya kazi katika filamu, matangazo, filamu za uhalisia na utayarishaji wa moja kwa moja nchini Misri, Ghuba na kwingineko.' }],
};

/** Shape shared by the API's team records and the editorial fallback list. */
type TeamMember = {
  slug?: string;
  name?: string;
  role?: string;
  bio?: string;
  image?: string;
};

export default function About({ initialData, initialLocale }: { initialData: AboutType | null; initialLocale: string }) {
  const { locale, t } = useLanguage();
  const tf = (s: string) => (['fr', 'de', 'es', 'it', 'pt', 'ru', 'tr', 'pl', 'zh', 'ja', 'ko', 'sw'].includes(locale) ? t(s) : s); // reviewed-language corrections from ui-translations (all but English and Arabic)
  const { data: aboutData, loading } = usePageData(initialData, initialLocale, getAboutData);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white/50 font-mono2 text-sm">{t('Loading...')}</div>
      </div>
    );
  }

  const apiTeam = aboutData?.team || [];
  const fallbackTeam = FALLBACK_TEAM_BY_LOCALE[locale] ?? FALLBACK_TEAM_BY_LOCALE.en;
  // If the API's team member role/bio came back as mojibake (????), prefer
  // the clean fallback role while keeping the API's photo when available.
  const cleanRole = (m: TeamMember | undefined, fb: TeamMember) => {
    const role = m?.role || fb.role || '';
    return !role || /^\?+$/.test(role) || role.includes('?') ? fb.role : role;
  };
  const isRealName = (name: unknown): name is string => typeof name === "string" && name.length > 1 && !name.includes("?");

  /*
   * Repair each field on its own.
   *
   * The previous version kept an API record whenever its *name* looked clean,
   * and the CMS stores this team with a readable Latin name beside an Arabic
   * role saved in the wrong encoding — so "Khaled Bendary" passed the check and
   * carried "?????? ????????" onto the live page with it. Match the fallback by
   * name as well as slug, because these records ship no slug at all.
   */
  const matchFallback = (m: TeamMember) => {
    const name = (m.name || "").trim().toLowerCase();
    return fallbackTeam.find(
      (fb) => (m.slug && fb.slug === m.slug) || (fb.slug || "").replace(/-/g, " ") === name,
    );
  };

  const team: TeamMember[] = apiTeam.length
    ? apiTeam.map((m: TeamMember) => {
        const fb = matchFallback(m);
        if (!fb) return m;
        return {
          slug: fb.slug,
          name: isRealName(m.name) ? m.name : fb.name,
          role: cleanRole(m, fb),
          bio: m.bio && !m.bio.includes("?") ? m.bio : fb.bio,
          image: typeof m.image === "string" ? m.image : undefined,
        };
      })
    : fallbackTeam;
  const partnerLabels = aboutData?.partnerLabels || [];

  return (
    <>
      <section className="px-5 md:px-10 pt-32 md:pt-44 pb-16 md:pb-24">
        <p className="font-mono2 text-[11px] tracking-[0.3em] uppercase text-white/50 mb-6">( {t(['fr', 'de', 'es', 'it', 'pt', 'ru', 'tr', 'pl', 'zh', 'ja', 'ko', 'sw'].includes(locale) && /^\d+$/.test(aboutData?.page?.badge ?? '') ? 'About' : (aboutData?.page?.badge || 'About'))} )</p>
        <SplitWords
          as="h1"
          text={t("About The Untold Story")}
          style={fitTitleStyle(t("About The Untold Story"), { locale })}
          className="fit-title [--t-max:8vw] md:[--t-max:3vw] font-display heading-ar-spacious font-black uppercase tracking-tight leading-[0.95]"
        />
      </section>

      <section className="px-5 md:px-10 pb-20 md:pb-28">
        <div className="border-t border-white/10 pt-14">
          <div className="read-col space-y-8">
            <p className="font-mono2 text-[10px] tracking-[0.3em] uppercase text-white/55">( {t('About')} )</p>
            <SplitWords
              as="h2"
              text={t("Where story meets execution. Predictable budgets. Premium results.")}
              className="font-display heading-ar-spacious font-bold text-2xl md:text-3xl leading-[1.3] tracking-tight normal-case"
            />
            <Reveal>
              <p className="text-white/70 leading-[1.8] text-base md:text-[1.0625rem]">
                {t(aboutData?.page?.subtitle || 'Under the leadership of CEO Khaled Bendary, our team owns the complete production cycle: strategy and planning, filming, live execution, post-production, delivery and localization. Brands, platforms, broadcasters, institutions and international crews trust us with the stories that matter most to them — and 90% come back for the next one.')}
              </p>
            </Reveal>
            <Reveal>
              <p className="text-white/70 leading-[1.8] text-base md:text-[1.0625rem]">
                {t('Based in Egyptian Media Production City, with offices in Dubai and Jeddah, we run film, advertising, documentary, corporate, live, post and original-IP work to the same standard. Permits, crews, locations and finishing sit in one team, so international productions in Egypt do not have to assemble a vendor chain from scratch.')}
              </p>
            </Reveal>
            <Reveal>
              <p className="text-white/70 leading-[1.8] text-base md:text-[1.0625rem]">
                {t('That is why clients return: one point of contact, a budget that holds, and a picture that still looks like the brief when it lands in every language and every cutdown.')}
              </p>
            </Reveal>
            {/* The one place the site explains its second name (see src/lib/brand.ts). */}
            <Reveal>
              <p className="text-white/70 leading-[1.8] text-base md:text-[1.0625rem]">
                {t('Internationally, The Untold Story is also known as Global Untold Story, the name behind globaluntoldstory.com.')}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Image strip */}
      <section className="grid md:grid-cols-2 border-y border-white/10">
        <div className="img-zoom relative aspect-[4/3] md:aspect-auto md:h-[70vh]">
          <Image src="/images/film-crew-pyramids-production.jpg" alt={tf('The Untold Story crew filming at the Giza pyramids')} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </div>
        <div className="img-zoom relative aspect-[4/3] md:aspect-auto md:h-[70vh] border-t md:border-t-0 md:border-s border-white/10">
          <Image src="/images/hero-giza-pyramids.jpg" alt={tf('The Untold Story team at the pyramids of Giza, Egypt')} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>

      {/* Team */}
      <section className="px-5 md:px-10 py-20 md:py-32">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="font-mono2 text-[11px] tracking-[0.3em] uppercase text-white/50 mb-4">( {t('About')} )</p>
            <SplitWords
              text={t("Our Work")}
              style={fitTitleStyle(t("Our Work"), { locale })}
              className="fit-title [--t-max:8vw] md:[--t-max:3vw] font-display heading-ar-spacious font-extrabold uppercase tracking-tight leading-[0.95]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-white/10 border border-white/10">
          {team.map((member: TeamMember, i: number) => (
            <Reveal key={member.slug || member.name || i} delay={i * 0.05} className="bg-[#0a0a0a]">
              <div className="aspect-square flex flex-col justify-between p-6 group hover:bg-[#141414] transition-colors">
                <span className="font-mono2 text-[10px] text-white/55">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <div className="relative w-12 h-12 rounded-full border border-white/20 mb-4 flex items-center justify-center font-display font-extrabold text-lg group-hover:bg-[#fafafa] group-hover:text-[#0a0a0a] transition-colors duration-500 overflow-hidden">
                    {member.image ? (
                      <Image src={member.image} alt={member.name || t('Team Member')} fill sizes="48px" className="object-cover" />
                    ) : (
                      member.name?.[0] || '?'
                    )}
                  </div>
                  <p className="font-display font-bold uppercase text-xl">{member.name || t('Team Member')}</p>
                  <p className="font-mono2 text-[9px] tracking-[0.2em] uppercase text-white/55 mt-1">{member.role ? tf(member.role) : t('Production')}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-6">
          <p className="font-mono2 text-[10px] tracking-[0.25em] uppercase text-white/55">{t('Led by Khaled Bendary — CEO')}</p>
        </Reveal>
      </section>

      {/* Partner labels */}
      {partnerLabels.length > 0 && (
        <section className="py-16 border-y border-white/10">
          <p className="px-5 md:px-10 font-mono2 text-[11px] tracking-[0.3em] uppercase text-white/50 mb-8">( {t('Trusted by the titans')} )</p>
          <Marquee duration={45}>
            {partnerLabels.map((label: string, i: number) => (
              <span key={i} className="font-display font-extrabold uppercase text-3xl md:text-5xl mx-6 text-outline whitespace-nowrap">
                {t(label)}
              </span>
            ))}
          </Marquee>
        </section>
      )}

      {/* Offices */}
      <section className="px-5 md:px-10 py-20 md:py-32">
        <p className="font-mono2 text-[11px] tracking-[0.3em] uppercase text-white/50 mb-4">( {t('Offices')} )</p>
        <SplitWords
          text={t('Three grounds. One standard.')}
          style={fitTitleStyle(t('Three grounds. One standard.'), { locale })}
          className="fit-title [--t-max:8vw] md:[--t-max:3vw] font-display heading-ar-spacious font-extrabold uppercase tracking-tight leading-[0.95] mb-14"
        />
        <div className="grid md:grid-cols-3 gap-px bg-white/10 border border-white/10">
          {[
            { city: 'Cairo', address: 'Egyptian Media Production City' },
            { city: 'Dubai', address: 'Business Bay, Dubai, UAE' },
            { city: 'Jeddah', address: 'Jeddah, Saudi Arabia' },
          ].map(({ city, address }, i) => (
            <Reveal key={city} delay={i * 0.1} className="bg-[#0a0a0a]">
              <div className="p-8 md:p-10 min-h-[260px] flex flex-col">
                <span className="font-display font-black text-6xl text-outline leading-none">{String(i + 1).padStart(2, '0')}</span>
                <div className="mt-auto">
                  <h3 className="font-display font-extrabold uppercase text-2xl mb-2">{t(city)}</h3>
                  <p className="text-white/50 text-sm mb-1">{t(address)}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-12">
          <Link href="/contact">
            <Magnetic>
              <span className="inline-flex items-center gap-3 bg-[#fafafa] text-[#0a0a0a] px-8 py-4 font-mono2 text-[11px] tracking-[0.25em] uppercase hover:bg-white transition-colors">
                {t('Get in touch')} <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </span>
            </Magnetic>
          </Link>
        </Reveal>
      </section>
    </>
  );
}
