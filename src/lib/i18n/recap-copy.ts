import type { FilmEntry } from "@/types/recap";
import type { Locale, PersonaKey } from "./types";

/* ------------------------------------------------------------------ */
/* 1. Intro Possessive Header ("Noppawong’s 2026" localized per lang)  */
/* ------------------------------------------------------------------ */
export function formatIntroOwner(
  locale: Locale,
  displayName: string,
  year: number
): { prefix?: string; main: string; accent: string; accentFirst?: boolean } {
  switch (locale) {
    case "th":
      return { prefix: `ปี ${year} ของ`, main: displayName, accent: `${year}`, accentFirst: true };
    case "zh":
      return { main: displayName, accent: ` 的 ${year}` };
    case "ja":
      return { main: displayName, accent: ` の ${year}年` };
    case "ko":
      return { main: displayName, accent: `의 ${year}년` };
    case "es":
      return { prefix: `El ${year} de`, main: displayName, accent: `${year}`, accentFirst: true };
    case "fr":
      return { prefix: `Le ${year} de`, main: displayName, accent: `${year}`, accentFirst: true };
    case "ru":
      return { prefix: `${year}-й`, main: displayName, accent: `${year}`, accentFirst: true };
    case "pt":
      return { prefix: `O ${year} de`, main: displayName, accent: `${year}`, accentFirst: true };
    default:
      return { main: displayName, accent: `’s ${year}` };
  }
}

/* ------------------------------------------------------------------ */
/* 2. Opening → Closing Timeline Day Span                             */
/* ------------------------------------------------------------------ */
export function formatDaySpan(locale: Locale, days: number): string {
  const n = Math.max(0, Math.round(days));
  switch (locale) {
    case "th":
      return `ตลอด ${n} วัน`;
    case "zh":
      return `跨越 ${n} 天`;
    case "ja":
      return `${n}日間の旅`;
    case "ko":
      return `${n}일의 여정`;
    case "es":
      return `${n} DÍAS`;
    case "fr":
      return `${n} JOURS`;
    case "ru":
      return `${n} ДН.`;
    case "pt":
      return `${n} DIAS`;
    default:
      return `${n} DAYS`;
  }
}

export const TIMELINE_EDGE_LABELS: Record<
  Locale,
  { opening: string; closing: string }
> = {
  en: { opening: "OPENING", closing: "CLOSING" },
  th: { opening: "เปิดม่าน", closing: "ปิดม่าน" },
  zh: { opening: "开幕", closing: "闭幕" },
  ja: { opening: "開幕", closing: "閉幕" },
  ko: { opening: "개막", closing: "폐막" },
  es: { opening: "APERTURA", closing: "CLAUSURA" },
  fr: { opening: "OUVERTURE", closing: "CLÔTURE" },
  ru: { opening: "ОТКРЫТИЕ", closing: "ЗАКРЫТИЕ" },
  pt: { opening: "ABERTURA", closing: "ENCERRAMENTO" },
};

/* ------------------------------------------------------------------ */
/* 3. Monthly Rhythm Localized Labels & Short Months                  */
/* ------------------------------------------------------------------ */
export const SHORT_MONTHS: Record<Locale, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
  zh: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  ja: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  ko: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
  es: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
  fr: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"],
  ru: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
  pt: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
};

export interface MonthlyCopy {
  avgPerMonth: string;
  activeMonths: string;
  quietest: string;
  peakTiePrefix: string;
  eachSuffix: string;
}

export const MONTHLY_COPY: Record<Locale, MonthlyCopy> = {
  en: {
    avgPerMonth: "AVG / MONTH",
    activeMonths: "ACTIVE MONTHS",
    quietest: "QUIETEST",
    peakTiePrefix: "PEAK MONTHS:",
    eachSuffix: "EACH",
  },
  th: {
    avgPerMonth: "เฉลี่ย / เดือน",
    activeMonths: "เดือนที่ดูหนัง",
    quietest: "เดือนที่เงียบสุด",
    peakTiePrefix: "เดือนที่ดูเยอะสุด:",
    eachSuffix: "เท่ากัน",
  },
  zh: {
    avgPerMonth: "月均观影",
    activeMonths: "活跃月份",
    quietest: "最安静月份",
    peakTiePrefix: "观影峰值：",
    eachSuffix: "各",
  },
  ja: {
    avgPerMonth: "月平均",
    activeMonths: "鑑賞した月",
    quietest: "一番静かな月",
    peakTiePrefix: "最多鑑賞月:",
    eachSuffix: "タイ",
  },
  ko: {
    avgPerMonth: "월 평균",
    activeMonths: "활동한 달",
    quietest: "가장 한산한 달",
    peakTiePrefix: "최다 관람월:",
    eachSuffix: "동률",
  },
  es: {
    avgPerMonth: "PROM. / MES",
    activeMonths: "MESES ACTIVOS",
    quietest: "MÁS TRANQUILO",
    peakTiePrefix: "MESES RÉCORD:",
    eachSuffix: "C/U",
  },
  fr: {
    avgPerMonth: "MOY. / MOIS",
    activeMonths: "MOIS ACTIFS",
    quietest: "PLUS CALME",
    peakTiePrefix: "MOIS RECORDS :",
    eachSuffix: "CHACUN",
  },
  ru: {
    avgPerMonth: "В СРЕДНЕМ / МЕС",
    activeMonths: "АКТИВНЫХ МЕС.",
    quietest: "САМЫЙ ТИХИЙ",
    peakTiePrefix: "ПИКОВЫЕ МЕСЯЦЫ:",
    eachSuffix: "ПО",
  },
  pt: {
    avgPerMonth: "MÉDIA / MÊS",
    activeMonths: "MESES ATIVOS",
    quietest: "MAIS CALMO",
    peakTiePrefix: "MESES RECORDE:",
    eachSuffix: "CADA",
  },
};

/* ------------------------------------------------------------------ */
/* 4. Rewatches Localized Headers & Badges                            */
/* ------------------------------------------------------------------ */
export const REWATCH_COPY: Record<
  Locale,
  {
    headerFilm: string;
    headerCount: string;
    comfortFilm: string;
    comfortFilms: string;
    rewatchLogs: string;
    timesLabel: (n: number) => string;
    returnedLabel: string;
  }
> = {
  en: {
    headerFilm: "FILM TITLE",
    headerCount: "REPLAYS",
    comfortFilm: "COMFORT FILM",
    comfortFilms: "COMFORT FILMS",
    rewatchLogs: "REWATCH LOGS",
    timesLabel: (n) => `×${n} WATCHED`,
    returnedLabel: "REWATCHED",
  },
  th: {
    headerFilm: "ชื่อเรื่อง",
    headerCount: "จำนวนครั้ง",
    comfortFilm: "หนังคู่ใจ",
    comfortFilms: "หนังคู่ใจ",
    rewatchLogs: "ครั้งที่ดูซ้ำ",
    timesLabel: (n) => `ดูซ้ำ ×${n}`,
    returnedLabel: "ดูซ้ำแล้ว",
  },
  zh: {
    headerFilm: "片名",
    headerCount: "重看次数",
    comfortFilm: "重温爱片",
    comfortFilms: "部重温爱片",
    rewatchLogs: "次重看记录",
    timesLabel: (n) => `重看 ×${n}`,
    returnedLabel: "已重温",
  },
  ja: {
    headerFilm: "作品名",
    headerCount: "鑑賞回数",
    comfortFilm: "リピート作品",
    comfortFilms: "本のリピート作",
    rewatchLogs: "回の再鑑賞",
    timesLabel: (n) => `×${n} 回鑑賞`,
    returnedLabel: "再鑑賞",
  },
  ko: {
    headerFilm: "작품명",
    headerCount: "관람 횟수",
    comfortFilm: "인생 재관람작",
    comfortFilms: "편의 재관람작",
    rewatchLogs: "회 재관람",
    timesLabel: (n) => `×${n} 회 관람`,
    returnedLabel: "재관람",
  },
  es: {
    headerFilm: "TÍTULO",
    headerCount: "VECES",
    comfortFilm: "PELÍCULA REFUGIO",
    comfortFilms: "PELÍCULAS REFUGIO",
    rewatchLogs: "REVISIONES",
    timesLabel: (n) => `×${n} VECES`,
    returnedLabel: "REVISTA",
  },
  fr: {
    headerFilm: "TITRE DU FILM",
    headerCount: "SÉANCES",
    comfortFilm: "FILM REFUGE",
    comfortFilms: "FILMS REFUGES",
    rewatchLogs: "REVISIONNAGES",
    timesLabel: (n) => `×${n} FOIS`,
    returnedLabel: "REVU",
  },
  ru: {
    headerFilm: "НАЗВАНИЕ",
    headerCount: "ПРОСМОТРЫ",
    comfortFilm: "ФИЛЬМ ДЛЯ ДУШИ",
    comfortFilms: "ФИЛЬМОВ ДЛЯ ДУШИ",
    rewatchLogs: "ПЕРЕСМОТРОВ",
    timesLabel: (n) => `×${n} РАЗА`,
    returnedLabel: "ПЕРЕСМОТРЕН",
  },
  pt: {
    headerFilm: "TÍTULO",
    headerCount: "VEZES",
    comfortFilm: "FILME DE CONFORTO",
    comfortFilms: "FILMES DE CONFORTO",
    rewatchLogs: "REWATCHES",
    timesLabel: (n) => `×${n} VEZES`,
    returnedLabel: "REASSISTIDO",
  },
};

/* ------------------------------------------------------------------ */
/* 5. Critic Persona (Title + 1-Line Personality Tagline, 9 Locales)  */
/* ------------------------------------------------------------------ */
export function getPersonaKey(avg: number | null): PersonaKey {
  if (avg === null) return "observer";
  if (avg >= 4.2) return "generous";
  if (avg >= 3.7) return "warm";
  if (avg >= 3.2) return "balanced";
  if (avg >= 2.6) return "sharp";
  return "tough";
}

export const CRITIC_PERSONAS: Record<
  Locale,
  Record<PersonaKey, { title: string; subtitle: string }>
> = {
  en: {
    observer: {
      title: "Pure Observer",
      subtitle: "You watch for the experience, not the scorecard.",
    },
    generous: {
      title: "Generous Soul",
      subtitle: "You find the magic in almost everything you watch.",
    },
    warm: {
      title: "Warm Cinephile",
      subtitle: "High taste, big heart — great films stay with you.",
    },
    balanced: {
      title: "Balanced Critic",
      subtitle: "Fair eyes and steady standards across the whole year.",
    },
    sharp: {
      title: "Selective Eye",
      subtitle: "Stars don’t come easy on your reel.",
    },
    tough: {
      title: "Tough Crowd",
      subtitle: "If a film earned five stars from you, it earned history.",
    },
  },
  th: {
    observer: {
      title: "ผู้ชมสายอินล้วน",
      subtitle: "คุณดูหนังเพื่อซึมซับความรู้สึก ไม่ยึดติดกับคะแนนดาว",
    },
    generous: {
      title: "คอหนังหัวใจอบอุ่น",
      subtitle: "คุณมองเห็นเสน่ห์และเวทมนตร์ในแทบทุกเรื่องที่ดู",
    },
    warm: {
      title: "สายอินรสนิยมดี",
      subtitle: "รสนิยมเฉียบแต่เปิดใจ — หนังดีๆ มักติดอยู่ในใจคุณเสมอ",
    },
    balanced: {
      title: "นักวิจารณ์สายสมดุล",
      subtitle: "ให้ดาวตรงไปตรงมา มาตรฐานนิ่งตลอดทั้งปี",
    },
    sharp: {
      title: "สายตาเฉียบคม",
      subtitle: "กว่าจะคว้าดาวสูงๆ จากคุณได้ หนังเรื่องนั้นต้องเด็ดจริง",
    },
    tough: {
      title: "กรรมการสายโหด",
      subtitle: "ถ้าเรื่องไหนได้ 5 ดาวจากคุณ แปลว่าขึ้นหิ้งระดับตำนานแน่นอน",
    },
  },
  zh: {
    observer: {
      title: "纯粹观影者",
      subtitle: "你只沉浸于光影体验，从不被分数束缚。",
    },
    generous: {
      title: "温柔影迷",
      subtitle: "你总能在几乎每部电影里发现动人的闪光点。",
    },
    warm: {
      title: "暖心迷影人",
      subtitle: "品味出众又不失热忱，好电影总能留住你的心。",
    },
    balanced: {
      title: "理性评片人",
      subtitle: "一整年眼光公允，评分标准沉稳如一。",
    },
    sharp: {
      title: "挑剔的眼光",
      subtitle: "想在你的胶片上拿高分，绝非易事。",
    },
    tough: {
      title: "硬核严苛派",
      subtitle: "能从你手中拿到五星的电影，必是载入史册之作。",
    },
  },
  ja: {
    observer: {
      title: "純粋な鑑賞者",
      subtitle: "点数にとらわれず、映画そのものの体験を楽しむタイプ。",
    },
    generous: {
      title: "優しきシネフィル",
      subtitle: "観た作品のほとんどに、美しい魔法を見つけ出せます。",
    },
    warm: {
      title: "温かな映画通",
      subtitle: "確かな審美眼と豊かな感性。良い映画はいつも心に残ります。",
    },
    balanced: {
      title: "バランス派の批評家",
      subtitle: "一年を通してフェアな視点とブレない基準を持っています。",
    },
    sharp: {
      title: "鋭い選球眼",
      subtitle: "あなたのフィルムで高評価を勝ち取るのは簡単ではありません。",
    },
    tough: {
      title: "辛口の名批評家",
      subtitle: "あなたから満点を得た映画は、間違いなく歴史に残る傑作です。",
    },
  },
  ko: {
    observer: {
      title: "순수한 관객",
      subtitle: "별점보다 영화 그 자체의 여운을 온전히 즐기는 타입이에요.",
    },
    generous: {
      title: "따뜻한 시네필",
      subtitle: "보는 작품마다 숨은 매력을 기가 막히게 찾아내시네요.",
    },
    warm: {
      title: "다정한 영화광",
      subtitle: "안목은 높지만 마음은 열려 있어, 좋은 영화가 오래 남아요.",
    },
    balanced: {
      title: "균형 잡힌 평론가",
      subtitle: "올 한 해 내내 공정하고 일관된 기준으로 별점을 매겼어요.",
    },
    sharp: {
      title: "까다로운 안목",
      subtitle: "당신의 필름에서 높은 별점을 얻기란 쉽지 않죠.",
    },
    tough: {
      title: "냉철한 심사위원",
      subtitle: "당신에게 5점을 받았다면 그 영화는 이미 명작 반열이에요.",
    },
  },
  es: {
    observer: {
      title: "Observador Puro",
      subtitle: "Ves cine por la experiencia, sin atarte a las notas.",
    },
    generous: {
      title: "Alma Generosa",
      subtitle: "Encuentras magia en casi cada película que ves.",
    },
    warm: {
      title: "Cinéfilo Apasionado",
      subtitle: "Buen ojo y gran corazón: el buen cine se queda contigo.",
    },
    balanced: {
      title: "Crítico Equilibrado",
      subtitle: "Mirada justa y criterio constante durante todo el año.",
    },
    sharp: {
      title: "Ojo Exigente",
      subtitle: "Las estrellas no se regalan en tu rollo.",
    },
    tough: {
      title: "Jurado Implacable",
      subtitle: "Si una película se llevó tus cinco estrellas, hizo historia.",
    },
  },
  fr: {
    observer: {
      title: "Pur Spectateur",
      subtitle: "Vous vivez le cinéma pour l’émotion, pas pour les notes.",
    },
    generous: {
      title: "Âme Généreuse",
      subtitle: "Vous savez voir la magie dans presque chaque séance.",
    },
    warm: {
      title: "Cinéphile Passionné",
      subtitle: "Goût sûr et grand cœur — les grands films vous marquent.",
    },
    balanced: {
      title: "Critique Équilibré",
      subtitle: "Regard juste et barème constant tout au long de l’année.",
    },
    sharp: {
      title: "Regard Exigeant",
      subtitle: "Chez vous, chaque étoile se mérite vraiment.",
    },
    tough: {
      title: "Jury Inflexible",
      subtitle: "Un 5 étoiles de votre part, c’est l’entrée au panthéon.",
    },
  },
  ru: {
    observer: {
      title: "Чистый зритель",
      subtitle: "Ты смотришь кино ради эмоций, а не ради оценок.",
    },
    generous: {
      title: "Щедрый киноман",
      subtitle: "Ты умеешь находить магию почти в каждом фильме.",
    },
    warm: {
      title: "Душевный синефил",
      subtitle: "Отличный вкус и открытое сердце — хорошее кино остаётся с тобой.",
    },
    balanced: {
      title: "Взвешенный критик",
      subtitle: "Честный взгляд и ровная шкала оценок весь год.",
    },
    sharp: {
      title: "Острый глаз",
      subtitle: "Высокие звёзды у тебя просто так не достаются.",
    },
    tough: {
      title: "Строгое жюри",
      subtitle: "Если фильм получил от тебя 5 звёзд — это уже классика.",
    },
  },
  pt: {
    observer: {
      title: "Observador Puro",
      subtitle: "Você assiste pela experiência, sem se prender às notas.",
    },
    generous: {
      title: "Alma Generosa",
      subtitle: "Você enxerga magia em quase tudo o que assiste.",
    },
    warm: {
      title: "Cinéfilo Apaixonado",
      subtitle: "Bom gosto e coração aberto — grandes filmes ficam com você.",
    },
    balanced: {
      title: "Crítico Equilibrado",
      subtitle: "Olhar justo e régua firme durante o ano inteiro.",
    },
    sharp: {
      title: "Olhar Exigente",
      subtitle: "Estrelas altas não vêm fácil no seu rolo.",
    },
    tough: {
      title: "Júri Implacável",
      subtitle: "Se um filme levou cinco estrelas suas, entrou para a história.",
    },
  },
};

export const RATINGS_META_COPY: Record<
  Locale,
  { verdictLabel: string; modeLabel: string }
> = {
  en: { verdictLabel: "CRITIC VERDICT", modeLabel: "MOST GIVEN" },
  th: { verdictLabel: "บุคลิกการให้ดาว", modeLabel: "ให้บ่อยสุด" },
  zh: { verdictLabel: "影评人格", modeLabel: "最常给出" },
  ja: { verdictLabel: "批評家タイプ", modeLabel: "最多評価" },
  ko: { verdictLabel: "별점 성향", modeLabel: "최다 별점" },
  es: { verdictLabel: "PERFIL CRÍTICO", modeLabel: "MÁS DADA" },
  fr: { verdictLabel: "PROFIL CRITIQUE", modeLabel: "LA PLUS DONNÉE" },
  ru: { verdictLabel: "ПРОФИЛЬ КРИТИКА", modeLabel: "ЧАЩЕ ВСЕГО" },
  pt: { verdictLabel: "PERFIL CRÍTICO", modeLabel: "MAIS DADA" },
};

/* ------------------------------------------------------------------ */
/* 6. Featured Review Spotlight Reason (Localized across 9 Locales)   */
/* ------------------------------------------------------------------ */
export function formatReviewSpotlightReason(
  locale: Locale,
  review: FilmEntry,
  reviewCount: number,
  isLongest: boolean,
  yearLabel: string
): string {
  const isFive = review.rating === 5;
  const isLiked = review.liked;

  if (reviewCount <= 1) {
    const map: Record<Locale, string> = {
      en: `Your only written review of ${yearLabel} — saved for the spotlight`,
      th: `รีวิวเดียวที่คุณเขียนในปี ${yearLabel} — เลยหยิบขึ้นจอเด่นให้เลย`,
      zh: `${yearLabel} 唯一一篇影评 —— 特别为你点亮聚光灯`,
      ja: `${yearLabel} 唯一のレビュー — スポットライトに選出しました`,
      ko: `${yearLabel} 유일하게 남긴 리뷰 — 스포트라이트로 선정했어요`,
      es: `Tu única reseña escrita de ${yearLabel} — directa al foco`,
      fr: `Votre unique critique de ${yearLabel} — mise sous le projecteur`,
      ru: `Твоя единственная рецензия за ${yearLabel} — в центре внимания`,
      pt: `Sua única resenha escrita em ${yearLabel} — direto para os holofotes`,
    };
    return map[locale];
  }

  if (isLongest && isFive) {
    const map: Record<Locale, string> = {
      en: `Picked from ${reviewCount} reviews — your longest 5★ favorite of ${yearLabel}`,
      th: `คัดจาก ${reviewCount} รีวิว — รีวิว 5★ ที่คุณเขียนยาวและอินที่สุดในปี ${yearLabel}`,
      zh: `精选自 ${reviewCount} 篇影评 —— 你在 ${yearLabel} 写得最走心的五星长评`,
      ja: `${reviewCount}本のレビューから選出 — ${yearLabel} 最も熱量の高い5つ星レビュー`,
      ko: `${reviewCount}편의 리뷰 중 선정 — ${yearLabel} 가장 정성껏 쓴 5점 리뷰`,
      es: `Elegida entre ${reviewCount} reseñas — tu favorita de 5★ más detallada`,
      fr: `Choisie parmi ${reviewCount} critiques — votre 5★ la plus passionnée`,
      ru: `Выбрано из ${reviewCount} рецензий — твой самый подробный 5★ отзыв`,
      pt: `Escolhida entre ${reviewCount} resenhas — sua 5★ mais apaixonada de ${yearLabel}`,
    };
    return map[locale];
  }

  if (isLongest) {
    const map: Record<Locale, string> = {
      en: `Picked from ${reviewCount} reviews — your longest written review of ${yearLabel}`,
      th: `คัดจาก ${reviewCount} รีวิว — รีวิวที่คุณเขียนยาวและละเอียดที่สุดในปี ${yearLabel}`,
      zh: `精选自 ${reviewCount} 篇影评 —— 你在 ${yearLabel} 写得最详尽的一篇`,
      ja: `${reviewCount}本のレビューから選出 — ${yearLabel} 最も言葉が詰まった一本`,
      ko: `${reviewCount}편의 리뷰 중 선정 — ${yearLabel} 가장 길고 진심 어린 기록`,
      es: `Elegida entre ${reviewCount} reseñas — tu reseña más extensa de ${yearLabel}`,
      fr: `Choisie parmi ${reviewCount} critiques — votre texte le plus complet de ${yearLabel}`,
      ru: `Выбрано из ${reviewCount} рецензий — твой самый развёрнутый отзыв за ${yearLabel}`,
      pt: `Escolhida entre ${reviewCount} resenhas — seu texto mais completo de ${yearLabel}`,
    };
    return map[locale];
  }

  if (isFive || isLiked) {
    const map: Record<Locale, string> = {
      en: `Picked from ${reviewCount} reviews — one of your most heartfelt favorites`,
      th: `คัดจาก ${reviewCount} รีวิว — หนึ่งในเรื่องโปรดที่คุณเขียนถึงได้ถึงอารมณ์ที่สุด`,
      zh: `精选自 ${reviewCount} 篇影评 —— 你最真情流露的爱片之一`,
      ja: `${reviewCount}本のレビューから選出 — 想いが特に溢れたお気に入りの一本`,
      ko: `${reviewCount}편의 리뷰 중 선정 — 애정이 듬뿍 담긴 대표 리뷰`,
      es: `Elegida entre ${reviewCount} reseñas — una de tus favoritas más sentidas`,
      fr: `Choisie parmi ${reviewCount} critiques — l’un de vos coups de cœur les plus vibrants`,
      ru: `Выбрано из ${reviewCount} рецензий — один из самых искренних твоих отзывов`,
      pt: `Escolhida entre ${reviewCount} resenhas — um dos seus comentários mais sinceros`,
    };
    return map[locale];
  }

  const map: Record<Locale, string> = {
    en: `Picked from ${reviewCount} reviews — one of your most detailed notes of ${yearLabel}`,
    th: `คัดจาก ${reviewCount} รีวิว — หนึ่งในบันทึกหลังดูจบที่ละเอียดที่สุดของคุณ`,
    zh: `精选自 ${reviewCount} 篇影评 —— 你最细致的一篇观影笔记`,
    ja: `${reviewCount}本のレビューから選出 — 特に丁寧に綴られた鑑賞メモ`,
    ko: `${reviewCount}편의 리뷰 중 선정 — 가장 인상 깊게 남긴 감상 기록`,
    es: `Elegida entre ${reviewCount} reseñas — una de tus notas más cuidadas`,
    fr: `Choisie parmi ${reviewCount} critiques — l’une de vos notes les plus détaillées`,
    ru: `Выбрано из ${reviewCount} рецензий — одна из твоих самых вдумчивых заметок`,
    pt: `Escolhida entre ${reviewCount} resenhas — uma das suas anotações mais caprichadas`,
  };
  return map[locale];
}

/* ------------------------------------------------------------------ */
/* 7. Dashboard Archive Table, Filters & Dossier Labels (9 Locales)   */
/* ------------------------------------------------------------------ */
export interface DashboardExtraCopy {
  colDate: string;
  colTitle: string;
  colYear: string;
  colRating: string;
  colTags: string;
  tagRewatch: string;
  tagLiked: string;
  noMatch: string;
  loadMore: string;
  showAll: string;
  showLess: string;
  allYears: string;
  undated: string;
  highlightReel: string;
  enrichingAllTime: string;
  allTimeGalleryTitle: string;
  watchedYearTitle: string;
  tabAllWatched: string;
  tabTheatrical: string;
  pageLabel: string;
  yoyEyebrow: string;
  yoyVs: string;
  reviewBadge: string;
  withReviewOnly: string;
  noReviewText: string;
  directorLabel: string;
  watchedOnLabel: string;
}

export const DASHBOARD_EXTRA_COPY: Record<Locale, DashboardExtraCopy> = {
  en: {
    colDate: "Date",
    colTitle: "Title",
    colYear: "Year",
    colRating: "Rating",
    colTags: "Tags",
    tagRewatch: "REWATCH",
    tagLiked: "LIKED",
    noMatch: "No films match this filter.",
    loadMore: "Load more",
    showAll: "Show all",
    showLess: "Collapse",
    allYears: "All Years",
    undated: "Watched (no date)",
    highlightReel: "HIGHLIGHT REEL · TOP RATED",
    enrichingAllTime: "Loading All-Time posters & credits",
    allTimeGalleryTitle: "All-Time Film Gallery",
    watchedYearTitle: "Watched in 2026",
    tabAllWatched: "All Watched",
    tabTheatrical: "2026 Theatrical",
    pageLabel: "PAGE",
    yoyEyebrow: "YEAR OVER YEAR",
    yoyVs: "vs",
    reviewBadge: "REVIEW",
    withReviewOnly: "With Review",
    noReviewText: "No written review logged for this screening.",
    directorLabel: "Director",
    watchedOnLabel: "Watched",
  },
  th: {
    colDate: "วันที่ดู",
    colTitle: "ชื่อเรื่อง",
    colYear: "ปีฉาย",
    colRating: "คะแนน",
    colTags: "แท็ก",
    tagRewatch: "ดูซ้ำ",
    tagLiked: "ถูกใจ",
    noMatch: "ไม่พบหนังที่ตรงกับเงื่อนไขนี้",
    loadMore: "โหลดเพิ่ม",
    showAll: "แสดงทั้งหมด",
    showLess: "ย่อรายการ",
    allYears: "ทุกปี",
    undated: "ดูแล้ว (ไม่ระบุวัน)",
    highlightReel: "เฟรมเด่นประจำคลัง · คะแนนสูงสุด",
    enrichingAllTime: "กำลังโหลดโปสเตอร์และข้อมูลคลังทั้งหมด",
    allTimeGalleryTitle: "คลังหนังที่ดูทั้งหมด",
    watchedYearTitle: "หนังทั้งหมดที่ดูในปี 2026",
    tabAllWatched: "ดูในปีนี้ทั้งหมด",
    tabTheatrical: "หนังโรง 2026",
    pageLabel: "หน้า",
    yoyEyebrow: "เทียบกับปีที่แล้ว",
    yoyVs: "เทียบปี",
    reviewBadge: "รีวิว",
    withReviewOnly: "มีรีวิว",
    noReviewText: "ยังไม่ได้เขียนรีวิวสำหรับเรื่องนี้",
    directorLabel: "ผู้กำกับ",
    watchedOnLabel: "วันที่ดู",
  },
  zh: {
    colDate: "观影日期",
    colTitle: "片名",
    colYear: "年份",
    colRating: "评分",
    colTags: "标记",
    tagRewatch: "重看",
    tagLiked: "喜欢",
    noMatch: "没有符合筛选条件的影片。",
    loadMore: "加载更多",
    showAll: "显示全部",
    showLess: "收起",
    allYears: "全部年份",
    undated: "已看（无日期）",
    highlightReel: "高分精选胶片",
    enrichingAllTime: "正在加载全部时间海报与资料",
    allTimeGalleryTitle: "全部观影片单",
    watchedYearTitle: "2026 年度观影片单",
    tabAllWatched: "今年全部",
    tabTheatrical: "2026 院线新片",
    pageLabel: "第",
    yoyEyebrow: "年度对比",
    yoyVs: "对比",
    reviewBadge: "影评",
    withReviewOnly: "有影评",
    noReviewText: "这部影片暂未留下文字影评。",
    directorLabel: "导演",
    watchedOnLabel: "观影日期",
  },
  ja: {
    colDate: "鑑賞日",
    colTitle: "タイトル",
    colYear: "公開年",
    colRating: "評価",
    colTags: "タグ",
    tagRewatch: "再鑑賞",
    tagLiked: "お気に入り",
    noMatch: "条件に一致する作品がありません。",
    loadMore: "もっと見る",
    showAll: "すべて表示",
    showLess: "折りたたむ",
    allYears: "すべての年",
    undated: "鑑賞済み（日付なし）",
    highlightReel: "ハイライトリール · 高評価作",
    enrichingAllTime: "全期間のポスター・作品情報を取得中",
    allTimeGalleryTitle: "全期間の鑑賞ギャラリー",
    watchedYearTitle: "2026年の鑑賞ギャラリー",
    tabAllWatched: "今年すべて",
    tabTheatrical: "2026 劇場公開作",
    pageLabel: "ページ",
    yoyEyebrow: "前年比較",
    yoyVs: "前年比",
    reviewBadge: "レビュー",
    withReviewOnly: "レビューあり",
    noReviewText: "この作品のレビューはまだ記録されていません。",
    directorLabel: "監督",
    watchedOnLabel: "鑑賞日",
  },
  ko: {
    colDate: "관람일",
    colTitle: "제목",
    colYear: "개봉",
    colRating: "별점",
    colTags: "태그",
    tagRewatch: "재관람",
    tagLiked: "좋아요",
    noMatch: "조건에 맞는 영화가 없어요.",
    loadMore: "더 보기",
    showAll: "전체 보기",
    showLess: "접기",
    allYears: "전체 연도",
    undated: "감상함 (날짜 없음)",
    highlightReel: "하이라이트 릴 · 최고 평점작",
    enrichingAllTime: "전체 기간 포스터 및 정보 불러오는 중",
    allTimeGalleryTitle: "전체 감상작 갤러리",
    watchedYearTitle: "2026년 감상작 갤러리",
    tabAllWatched: "올해 전체",
    tabTheatrical: "2026 개봉작",
    pageLabel: "페이지",
    yoyEyebrow: "전년 대비 비교",
    yoyVs: "비교",
    reviewBadge: "리뷰",
    withReviewOnly: "리뷰 있음",
    noReviewText: "이 작품에 남긴 리뷰가 아직 없어요.",
    directorLabel: "감독",
    watchedOnLabel: "관람일",
  },
  es: {
    colDate: "Fecha",
    colTitle: "Título",
    colYear: "Año",
    colRating: "Nota",
    colTags: "Etiquetas",
    tagRewatch: "REVISIÓN",
    tagLiked: "FAVORITA",
    noMatch: "Ninguna película coincide con el filtro.",
    loadMore: "Cargar más",
    showAll: "Ver todas",
    showLess: "Contraer",
    allYears: "Todos los años",
    undated: "Vistas (sin fecha)",
    highlightReel: "CARRETE DESTACADO · MEJOR VALORADAS",
    enrichingAllTime: "Cargando pósters y créditos históricos",
    allTimeGalleryTitle: "Galería de todo el tiempo",
    watchedYearTitle: "Vistas en 2026",
    tabAllWatched: "Todas en 2026",
    tabTheatrical: "Estrenos 2026",
    pageLabel: "PÁG.",
    yoyEyebrow: "COMPARATIVA ANUAL",
    yoyVs: "vs",
    reviewBadge: "RESEÑA",
    withReviewOnly: "Con reseña",
    noReviewText: "No hay reseña escrita registrada para esta película.",
    directorLabel: "Dirección",
    watchedOnLabel: "Vista",
  },
  fr: {
    colDate: "Date",
    colTitle: "Titre",
    colYear: "Année",
    colRating: "Note",
    colTags: "Tags",
    tagRewatch: "REVU",
    tagLiked: "AIMÉ",
    noMatch: "Aucun film ne correspond à ce filtre.",
    loadMore: "Charger plus",
    showAll: "Tout afficher",
    showLess: "Réduire",
    allYears: "Toutes années",
    undated: "Vus (sans date)",
    highlightReel: "SÉLECTION PHARE · MIEUX NOTÉS",
    enrichingAllTime: "Chargement des affiches de tout temps",
    allTimeGalleryTitle: "Galerie de tous les films",
    watchedYearTitle: "Films vus en 2026",
    tabAllWatched: "Tous vus",
    tabTheatrical: "Sorties 2026",
    pageLabel: "PAGE",
    yoyEyebrow: "COMPARAISON ANNUELLE",
    yoyVs: "vs",
    reviewBadge: "CRITIQUE",
    withReviewOnly: "Avec critique",
    noReviewText: "Aucune critique écrite n’a été enregistrée pour ce film.",
    directorLabel: "Réalisation",
    watchedOnLabel: "Vu le",
  },
  ru: {
    colDate: "Дата",
    colTitle: "Название",
    colYear: "Год",
    colRating: "Оценка",
    colTags: "Метки",
    tagRewatch: "ПЕРЕСМОТР",
    tagLiked: "ЛАЙК",
    noMatch: "Фильмы по фильтру не найдены.",
    loadMore: "Показать ещё",
    showAll: "Показать все",
    showLess: "Свернуть",
    allYears: "Все годы",
    undated: "Просмотрено (без даты)",
    highlightReel: "ИЗБРАННАЯ ПЛЁНКА · ЛУЧШИЕ ОЦЕНКИ",
    enrichingAllTime: "Загружаем постеры за всё время",
    allTimeGalleryTitle: "Вся коллекция фильмов",
    watchedYearTitle: "Посмотрено в 2026",
    tabAllWatched: "Все за год",
    tabTheatrical: "Премьеры 2026",
    pageLabel: "СТР.",
    yoyEyebrow: "СРАВНЕНИЕ ПО ГОДАМ",
    yoyVs: "к",
    reviewBadge: "ОТЗЫВ",
    withReviewOnly: "С отзывом",
    noReviewText: "Для этого просмотра текстовой рецензии пока нет.",
    directorLabel: "Режиссёр",
    watchedOnLabel: "Просмотр",
  },
  pt: {
    colDate: "Data",
    colTitle: "Título",
    colYear: "Ano",
    colRating: "Nota",
    colTags: "Tags",
    tagRewatch: "REWATCH",
    tagLiked: "CURTIDO",
    noMatch: "Nenhum filme encontrado com este filtro.",
    loadMore: "Carregar mais",
    showAll: "Mostrar todos",
    showLess: "Recolher",
    allYears: "Todos os anos",
    undated: "Assistidos (sem data)",
    highlightReel: "ROLO DESTAQUE · MAIORES NOTAS",
    enrichingAllTime: "Carregando pôsteres de todo o período",
    allTimeGalleryTitle: "Galeria de todos os filmes",
    watchedYearTitle: "Assistidos em 2026",
    tabAllWatched: "Todos no ano",
    tabTheatrical: "Estreias 2026",
    pageLabel: "PÁG.",
    yoyEyebrow: "COMPARATIVO ANUAL",
    yoyVs: "vs",
    reviewBadge: "RESENHA",
    withReviewOnly: "Com resenha",
    noReviewText: "Nenhuma resenha escrita registrada para este filme.",
    directorLabel: "Direção",
    watchedOnLabel: "Assistido",
  },
};

export interface TimeMachineCopy {
  eyebrow: string;
  title: string;
  decadesLabel: string;
  oldestLabel: string;
  longestLabel: string;
  shortestLabel: string;
  minUnit: string;
  cutsceneLead: string;
  cutscenePunch: string;
  releasesSubPrefix: string;
  countriesSubPrefix: string;
}

export const TIME_MACHINE_COPY: Record<Locale, TimeMachineCopy> = {
  en: {
    eyebrow: "CINEMA TIME MACHINE",
    title: "Eras & extremes.",
    decadesLabel: "MOST-WATCHED DECADES",
    oldestLabel: "OLDEST FILM",
    longestLabel: "LONGEST RUN",
    shortestLabel: "SHORTEST CUT",
    minUnit: "min",
    cutsceneLead: "Across the decades",
    cutscenePunch: "and screen extremes.",
    releasesSubPrefix: "FILMS RELEASED IN",
    countriesSubPrefix: "TOP DESTINATIONS STAMPED IN",
  },
  th: {
    eyebrow: "ยุคหนัง & ความยาว",
    title: "หนังยุคไหนที่คุณดูบ่อยสุด",
    decadesLabel: "ยุคหนังที่คุณดูมากที่สุด",
    oldestLabel: "เรื่องเก่าที่สุด",
    longestLabel: "ยาวที่สุด",
    shortestLabel: "สั้นที่สุด",
    minUnit: "นาที",
    cutsceneLead: "ข้ามยุคหนัง",
    cutscenePunch: "ยุคหนังที่ดูบ่อย\n*กับเรื่องเก่าสุดและยาวสุด*",
    releasesSubPrefix: "เรื่องที่เข้าฉายในปี",
    countriesSubPrefix: "ประเทศที่เดินทางผ่านจอในปี",
  },
  zh: {
    eyebrow: "电影时光机",
    title: "跨越年代与片长之最",
    decadesLabel: "最常看的年代",
    oldestLabel: "最老影片",
    longestLabel: "最长片长",
    shortestLabel: "最短片长",
    minUnit: "分钟",
    cutsceneLead: "穿越不同年代",
    cutscenePunch: "与片长之最",
    releasesSubPrefix: "部上映于",
    countriesSubPrefix: "个国家与地区的光影足迹 ·",
  },
  ja: {
    eyebrow: "シネマ・タイムマシン",
    title: "時代と上映時間の極み",
    decadesLabel: "よく観た年代",
    oldestLabel: "最古の作品",
    longestLabel: "最長作品",
    shortestLabel: "最短作品",
    minUnit: "分",
    cutsceneLead: "時代を超えて",
    cutscenePunch: "最古と最長の記録",
    releasesSubPrefix: "本が公開：",
    countriesSubPrefix: "か国を巡った映画の旅 ·",
  },
  ko: {
    eyebrow: "시네마 타임머신",
    title: "시대와 러닝타임의 기록",
    decadesLabel: "가장 많이 본 시대",
    oldestLabel: "가장 오래된 영화",
    longestLabel: "가장 긴 영화",
    shortestLabel: "가장 짧은 영화",
    minUnit: "분",
    cutsceneLead: "시대를 넘나들며",
    cutscenePunch: "가장 길고 짧은 기록",
    releasesSubPrefix: "편 개봉:",
    countriesSubPrefix: "개국을 여행한 영화 여권 ·",
  },
  es: {
    eyebrow: "MÁQUINA DEL TIEMPO",
    title: "Décadas y extremos.",
    decadesLabel: "DÉCADAS MÁS VISTAS",
    oldestLabel: "MÁS ANTIGUA",
    longestLabel: "MÁS LARGA",
    shortestLabel: "MÁS CORTA",
    minUnit: "min",
    cutsceneLead: "A través de décadas",
    cutscenePunch: "y extremos en pantalla.",
    releasesSubPrefix: "PELÍCULAS ESTRENADAS EN",
    countriesSubPrefix: "DESTINOS SELLADOS EN",
  },
  fr: {
    eyebrow: "MACHINE À REMONTER LE TEMPS",
    title: "Époques et extrêmes.",
    decadesLabel: "DÉCENNIES PRÉFÉRÉES",
    oldestLabel: "PLUS ANCIEN",
    longestLabel: "PLUS LONG",
    shortestLabel: "PLUS COURT",
    minUnit: "min",
    cutsceneLead: "À travers les époques",
    cutscenePunch: "et les extrêmes.",
    releasesSubPrefix: "FILMS SORTIS EN",
    countriesSubPrefix: "DESTINATIONS TAMPONNÉES EN",
  },
  ru: {
    eyebrow: "МАШИНА ВРЕМЕНИ",
    title: "Эпохи и крайности.",
    decadesLabel: "ЛЮБИМЫЕ ДЕСЯТИЛЕТИЯ",
    oldestLabel: "САМЫЙ СТАРЫЙ",
    longestLabel: "САМЫЙ ДЛИННЫЙ",
    shortestLabel: "САМЫЙ КОРОТКИЙ",
    minUnit: "мин",
    cutsceneLead: "Сквозь десятилетия",
    cutscenePunch: "и рекорды хронометража.",
    releasesSubPrefix: "ФИЛЬМОВ ВЫШЛО В",
    countriesSubPrefix: "СТРАН В КИНОПАСПОРТЕ ЗА",
  },
  pt: {
    eyebrow: "MÁQUINA DO TEMPO",
    title: "Décadas e extremos.",
    decadesLabel: "DÉCADAS MAIS VISTAS",
    oldestLabel: "MAIS ANTIGO",
    longestLabel: "MAIS LONGO",
    shortestLabel: "MAIS CURTO",
    minUnit: "min",
    cutsceneLead: "Através das décadas",
    cutscenePunch: "e extremos na tela.",
    releasesSubPrefix: "FILMES LANÇADOS EM",
    countriesSubPrefix: "DESTINOS CARIMBADOS EM",
  },
};

export interface HabitsCopy {
  streakLabel: string;
  streakUnit: string;
  marathonLabel: string;
  peakDayLabel: string;
  weekdays: [string, string, string, string, string, string, string];
}

export const HABITS_COPY: Record<Locale, HabitsCopy> = {
  en: {
    streakLabel: "LONGEST STREAK",
    streakUnit: "days",
    marathonLabel: "MARATHON DAY",
    peakDayLabel: "CINEMA DAY",
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  th: {
    streakLabel: "ดูติดกันยาวสุด",
    streakUnit: "วันติด",
    marathonLabel: "วันมาราธอน",
    peakDayLabel: "วันโปรดดูหนัง",
    weekdays: ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสฯ", "ศุกร์", "เสาร์"],
  },
  zh: {
    streakLabel: "最长连看",
    streakUnit: "天",
    marathonLabel: "单日最多",
    peakDayLabel: "观影最勤",
    weekdays: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
  },
  ja: {
    streakLabel: "最長連続",
    streakUnit: "日連続",
    marathonLabel: "1日最多",
    peakDayLabel: "よく観る曜日",
    weekdays: ["日曜", "月曜", "火曜", "水曜", "木曜", "金曜", "土曜"],
  },
  ko: {
    streakLabel: "최장 연속",
    streakUnit: "일 연속",
    marathonLabel: "하루 최다",
    peakDayLabel: "최애 요일",
    weekdays: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"],
  },
  es: {
    streakLabel: "RACHA MÁXIMA",
    streakUnit: "días",
    marathonLabel: "DÍA MARATÓN",
    peakDayLabel: "DÍA FAVORITO",
    weekdays: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
  },
  fr: {
    streakLabel: "SÉRIE RECORD",
    streakUnit: "jours",
    marathonLabel: "JOUR MARATHON",
    peakDayLabel: "JOUR FAVORI",
    weekdays: ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"],
  },
  ru: {
    streakLabel: "СЕРИЯ ДНЕЙ",
    streakUnit: "дн.",
    marathonLabel: "МАРАФОН",
    peakDayLabel: "ЛЮБИМЫЙ ДЕНЬ",
    weekdays: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
  },
  pt: {
    streakLabel: "SEQUÊNCIA",
    streakUnit: "dias",
    marathonLabel: "MARATONA",
    peakDayLabel: "DIA FAVORITO",
    weekdays: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  },
};

/* ------------------------------------------------------------------ */
/* 10. 2026 Releases / Theater Highlights Banner Copy                 */
/* ------------------------------------------------------------------ */
export interface TheaterHighlightCopy {
  inTheatersLabel: string;
  releasesLabel: (year: number) => string;
  highestRatedBadge: string;
}

export const THEATER_HIGHLIGHT_COPY: Record<Locale, TheaterHighlightCopy> = {
  en: {
    inTheatersLabel: "films watched in theaters",
    releasesLabel: (y) => `${y} releases watched`,
    highestRatedBadge: "HIGHEST RATED",
  },
  th: {
    inTheatersLabel: "เรื่องที่ดูในโรง",
    releasesLabel: (y) => `เรื่องที่เข้าฉายในปี ${y}`,
    highestRatedBadge: "คัดจากคะแนนสูงสุด",
  },
  zh: {
    inTheatersLabel: "部影院观影",
    releasesLabel: (y) => `部 ${y} 年新片`,
    highestRatedBadge: "评分最高",
  },
  ja: {
    inTheatersLabel: "本を映画館で鑑賞",
    releasesLabel: (y) => `本の ${y}年公開作`,
    highestRatedBadge: "高評価ピックアップ",
  },
  ko: {
    inTheatersLabel: "편 극장 관람",
    releasesLabel: (y) => `편의 ${y}년 개봉작`,
    highestRatedBadge: "최고 평점",
  },
  es: {
    inTheatersLabel: "películas en cine",
    releasesLabel: (y) => `estrenos de ${y} vistos`,
    highestRatedBadge: "MEJOR PUNTUADAS",
  },
  fr: {
    inTheatersLabel: "films vus en salle",
    releasesLabel: (y) => `sorties ${y} vues`,
    highestRatedBadge: "LES MIEUX NOTÉS",
  },
  ru: {
    inTheatersLabel: "фильмов в кинотеатре",
    releasesLabel: (y) => `новинок ${y} года`,
    highestRatedBadge: "ВЫСШИЕ ОЦЕНКИ",
  },
  pt: {
    inTheatersLabel: "filmes no cinema",
    releasesLabel: (y) => `lançamentos de ${y} vistos`,
    highestRatedBadge: "MAIS BEM AVALIADOS",
  },
};

/* ------------------------------------------------------------------ */
/* 11. Landing ZIP Badge + Final Cut Share Link Copy                  */
/* ------------------------------------------------------------------ */
export interface UtilityCopy {
  recommendedBadge: string;
  shareSiteLink: string;
  linkCopied: string;
}

export const UTILITY_COPY: Record<Locale, UtilityCopy> = {
  en: {
    recommendedBadge: "BEST",
    shareSiteLink: "Share URMOVIES with friends · Copy link",
    linkCopied: "Link copied — ready to share!",
  },
  th: {
    recommendedBadge: "แนะนำ",
    shareSiteLink: "แชร์เว็บนี้ให้เพื่อน · คัดลอกลิงก์",
    linkCopied: "คัดลอกลิงก์แล้ว พร้อมส่งต่อ!",
  },
  zh: {
    recommendedBadge: "推荐",
    shareSiteLink: "分享给朋友 · 复制链接",
    linkCopied: "链接已复制，快去分享吧！",
  },
  ja: {
    recommendedBadge: "おすすめ",
    shareSiteLink: "友達にシェア · リンクをコピー",
    linkCopied: "リンクをコピーしました！",
  },
  ko: {
    recommendedBadge: "추천",
    shareSiteLink: "친구에게 공유 · 링크 복사",
    linkCopied: "링크가 복사되었습니다!",
  },
  es: {
    recommendedBadge: "MEJOR",
    shareSiteLink: "Compartir URMOVIES · Copiar enlace",
    linkCopied: "¡Enlace copiado!",
  },
  fr: {
    recommendedBadge: "CONSEILLÉ",
    shareSiteLink: "Partager URMOVIES · Copier le lien",
    linkCopied: "Lien copié !",
  },
  ru: {
    recommendedBadge: "ЛУЧШЕ",
    shareSiteLink: "Поделиться URMOVIES · Копировать ссылку",
    linkCopied: "Ссылка скопирована!",
  },
  pt: {
    recommendedBadge: "MELHOR",
    shareSiteLink: "Compartilhar URMOVIES · Copiar link",
    linkCopied: "Link copiado!",
  },
};
