import { DEFAULT_LOCALE } from "@/lib/i18n";

/**
 * Search title and description of the cartoons page, one per language, plus the
 * one-line description each cartoon's page uses until its story is written.
 */
type CartoonsMeta = { title: string; description: string; about: (name: string) => string };

const META: Record<string, CartoonsMeta> = {
  en: {
    title: "Cartoons & Animation | The Untold Story",
    description: "See the cartoons and animated films produced by The Untold Story: the characters, the worlds and the story behind each one.",
    about: (name) => `${name}, a cartoon produced by The Untold Story. See the poster, the characters and frames from the film.`,
  },
  ar: {
    title: "الكرتون والرسوم المتحركة | The Untold Story",
    description: "شاهد أعمال الكرتون والرسوم المتحركة من إنتاج The Untold Story: الشخصيات والعوالم والحكاية وراء كل عمل.",
    about: (name) => `${name}، عمل كرتوني من إنتاج The Untold Story. شاهد الملصق والشخصيات ومشاهد من العمل.`,
  },
  de: {
    title: "Trickfilm & Animation | The Untold Story",
    description: "Trickfilme und Animationen von The Untold Story: die Figuren, die Welten und die Geschichte hinter jedem Film.",
    about: (name) => `${name}, ein Trickfilm von The Untold Story. Plakat, Figuren und Bilder aus dem Film.`,
  },
  es: {
    title: "Dibujos animados y animación | The Untold Story",
    description: "Descubre los dibujos animados y las películas de animación de The Untold Story: sus personajes, sus mundos y la historia de cada uno.",
    about: (name) => `${name}, una animación producida por The Untold Story. Mira el cartel, los personajes y algunos fotogramas.`,
  },
  fr: {
    title: "Dessins animés et animation | The Untold Story",
    description: "Découvrez les dessins animés et films d’animation produits par The Untold Story\u00a0: les personnages, les univers et l’histoire de chacun.",
    about: (name) => `${name}, un dessin animé produit par The Untold Story. Découvrez l’affiche, les personnages et des images du film.`,
  },
  it: {
    title: "Cartoni animati e animazione | The Untold Story",
    description: "Scopri i cartoni e i film d’animazione prodotti da The Untold Story: i personaggi, i mondi e la storia di ognuno.",
    about: (name) => `${name}, un cartone animato prodotto da The Untold Story. Guarda la locandina, i personaggi e alcuni fotogrammi.`,
  },
  pt: {
    title: "Desenhos animados e animação | The Untold Story",
    description: "Conheça os desenhos animados e filmes de animação produzidos pela The Untold Story: os personagens, os mundos e a história de cada um.",
    about: (name) => `${name}, um desenho animado produzido pela The Untold Story. Veja o cartaz, os personagens e cenas do filme.`,
  },
  tr: {
    title: "Çizgi Film ve Animasyon | The Untold Story",
    description: "The Untold Story yapımı çizgi filmleri ve animasyonları keşfedin: karakterler, dünyalar ve her birinin hikâyesi.",
    about: (name) => `${name}, The Untold Story yapımı bir çizgi film. Afişi, karakterleri ve filmden kareleri görün.`,
  },
  ru: {
    title: "Мультфильмы и анимация | The Untold Story",
    description: "Мультфильмы и анимационные работы The Untold Story: персонажи, миры и история каждого из них.",
    about: (name) => `${name}, мультфильм производства The Untold Story. Постер, персонажи и кадры из фильма.`,
  },
  zh: {
    title: "卡通与动画作品 | The Untold Story",
    description: "欣赏 The Untold Story 制作的卡通与动画作品，了解每部作品的角色、世界与故事。",
    about: (name) => `${name}，由 The Untold Story 制作的动画作品。查看海报、角色与画面。`,
  },
  ja: {
    title: "アニメーション作品 | The Untold Story",
    description: "The Untold Storyが制作したアニメーション作品をご紹介します。キャラクター、世界観、そして一つひとつの物語をご覧ください。",
    about: (name) => `${name}は、The Untold Storyが制作したアニメーション作品です。ポスター、キャラクター、場面をご覧ください。`,
  },
  ko: {
    title: "애니메이션 작품 | The Untold Story",
    description: "The Untold Story가 제작한 애니메이션 작품을 소개합니다. 캐릭터와 세계관, 그리고 각 작품의 이야기를 만나보십시오.",
    about: (name) => `${name}, The Untold Story가 제작한 애니메이션입니다. 포스터와 캐릭터, 작품 속 장면을 확인하십시오.`,
  },
  pl: {
    title: "Kreskówki i animacje | The Untold Story",
    description: "Zobacz kreskówki i filmy animowane The Untold Story: postacie, światy i historię każdego z nich.",
    about: (name) => `${name}, kreskówka wyprodukowana przez The Untold Story. Zobacz plakat, postacie i kadry z filmu.`,
  },
  sw: {
    title: "Katuni na Uhuishaji | The Untold Story",
    description: "Tazama katuni na filamu za uhuishaji zilizotayarishwa na The Untold Story: wahusika, ulimwengu wao na hadithi ya kila moja.",
    about: (name) => `${name}, katuni iliyotayarishwa na The Untold Story. Tazama bango, wahusika na picha kutoka kwenye filamu.`,
  },
};

export const cartoonsMeta = (locale: string): CartoonsMeta => META[locale] ?? META[DEFAULT_LOCALE];
