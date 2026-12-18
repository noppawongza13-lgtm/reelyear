export type Locale = "en" | "th" | "zh" | "ja" | "ko" | "es" | "fr" | "ru" | "pt";

export interface LocaleMeta {
  code: Locale;
  nativeName: string;
  englishName: string;
  flagIso2: string;
}

export const LOCALES: LocaleMeta[] = [
  { code: "en", nativeName: "English", englishName: "English", flagIso2: "gb" },
  { code: "th", nativeName: "ไทย", englishName: "Thai", flagIso2: "th" },
  { code: "zh", nativeName: "中文", englishName: "Chinese", flagIso2: "cn" },
  { code: "ja", nativeName: "日本語", englishName: "Japanese", flagIso2: "jp" },
  { code: "ko", nativeName: "한국어", englishName: "Korean", flagIso2: "kr" },
  { code: "es", nativeName: "Español", englishName: "Spanish", flagIso2: "es" },
  { code: "fr", nativeName: "Français", englishName: "French", flagIso2: "fr" },
  { code: "ru", nativeName: "Русский", englishName: "Russian", flagIso2: "ru" },
  { code: "pt", nativeName: "Português", englishName: "Portuguese", flagIso2: "br" },
];

export type PersonaKey =
  | "observer"
  | "generous"
  | "warm"
  | "balanced"
  | "sharp"
  | "tough";

export interface Dictionary {
  brand: {
    name: string;
    tagline: string;
  };
  nav: {
    guide: string;
    language: string;
  };
  landing: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2: string;
    subcopy: string;
    tabLink: string;
    tabUpload: string;
    quickFeed: string;
    fullArchive: string;
    linkLabel: string;
    linkPlaceholder: string;
    linkHelper: string;
    startScreening: string;
    uploadTitle: string;
    uploadSub: string;
    uploadButton: string;
    uploadTip: string;
    demoCta: string;
    privacyNote: string;
    admitOne: string;
    screeningYear: string;
    highlights: [string, string, string, string, string];
  };
  guide: {
    eyebrow: string;
    title: string;
    subtitle: string;
    close: string;
    tabs: {
      load: string;
      controls: string;
      export: string;
    };
    load: {
      zipBadge: string;
      zipTitle: string;
      zipDesc: string;
      zipSteps: [string, string, string];
      mobileTip: string;
      linkBadge: string;
      linkTitle: string;
      linkDesc: string;
      openExportBtn: string;
    };
    controls: {
      items: [
        { title: string; desc: string },
        { title: string; desc: string },
        { title: string; desc: string },
        { title: string; desc: string },
      ];
    };
    export: {
      saveTitle: string;
      saveDesc: string;
      cardTitle: string;
      cardDesc: string;
      privacyTitle: string;
      privacyDesc: string;
    };
  };
  legal: {
    unofficial: string;
    privacy: string;
    tmdbNotice: string;
  };
  partial: {
    eyebrow: string;
    titleA: string;
    titleB: string;
    body: string;
    loadedLabel: string;
    rangeLabel: string;
    step1: string;
    step2: string;
    step3: string;
    dropTitle: string;
    dropSub: string;
    openExport: string;
    continuePartial: string;
  };
  loading: {
    eyebrow: string;
    booth: string;
    fetchingLink: string;
    parsingZip: string;
    enrichingTmdb: string;
    finalizing: string;
    framesHint: string;
  };
  story: {
    skipToDashboard: string;
    backHome: string;
    tapHint: string;
    pausedLabel: string;
    pause: string;
    play: string;
    save: string;
    saving: string;
    saved: string;
    shareCard: string;
    swipeHint: string;
    swipeFilm: string;
    whyThisPick: string;
    inLabel: string;
    watchedThisYear: string;
    topInPrefix: string;
    units: {
      film: string;
      films: string;
      perWeek: string;
      reviews: string;
      rewatch: string;
      hours: string;
      days: string;
      reviewWritten: string;
      reviewsWritten: string;
      ofDiary: string;
    };
    cutscenes: {
      "big-number": { lead: string; punch: string };
      "first-last": { lead: string; punch: string };
      monthly: { lead: string; punch: string };
      theaters: { lead: string; punch: string };
      genres: { lead: string; punch: string };
      countries: { lead: string; punch: string };
      directors: { lead: string; punch: string };
      cast: { lead: string; punch: string };
      rewatches: { lead: string; punch: string };
      ratings: { lead: string; punch: string };
      "five-star": { lead: string; punch: string };
      reviews: { lead: string; punch: string };
      top4: { lead: string; punch: string };
      final: { lead: string; punch: string };
    };
    slides: {
      introEyebrow: string;
      introSubtitle: string;
      bigNumberEyebrow: string;
      bigNumberHeadlineA: string;
      bigNumberHeadlineB: string;
      bigNumberTitle: string;
      bigNumberSub: string;
      perWeek: string;
      rewatchesLabel: string;
      runtimeLabel: string;
      daysLabel: string;
      firstLastEyebrow: string;
      firstLastTitle: string;
      firstLabel: string;
      lastLabel: string;
      monthlyEyebrow: string;
      monthlyTitle: string;
      peakMonthPrefix: string;
      theatersEyebrow: string;
      theatersTitle: string;
      releasesEyebrow: string;
      releasesTitle: string;
      releasesSub: string;
      rewatchesEyebrow: string;
      rewatchesTitle: string;
      genresEyebrow: string;
      genresTitle: string;
      countriesEyebrow: string;
      countriesTitle: string;
      directorsEyebrow: string;
      directorsTitle: string;
      castEyebrow: string;
      castTitle: string;
      actorsLabel: string;
      actressesLabel: string;
      ratingsEyebrow: string;
      ratingsTitle: string;
      avgLabel: string;
      mostGivenLabel: string;
      fiveStarEyebrow: string;
      fiveStarTitle: string;
      fourHalfTitle: string;
      fourStarTitle: string;
      fiveStarEmpty: string;
      reviewsEyebrow: string;
      reviewsTitle: string;
      reviewsWritten: string;
      top4Eyebrow: string;
      top4Title: string;
      top4FallbackEyebrow: string;
      top4FallbackTitle: string;
      finalEyebrow: string;
      finalTitle: string;
      downloadCard: string;
      openDashboard: string;
    };
  };
  dashboard: {
    overviewEyebrow: string;
    replayStory: string;
    exportCard: string;
    newReel: string;
    scope2026: string;
    scopeAll: string;
    statsFilms: string;
    statsRewatches: string;
    statsAvgRating: string;
    statsRuntime: string;
    ratingsTitle: string;
    ratingsSub: string;
    clearFilter: string;
    monthlyTitle: string;
    genresTitle: string;
    countriesTitle: string;
    directorsTitle: string;
    actorsTitle: string;
    actressesTitle: string;
    theatersTitle: string;
    releasesTitle: string;
    rewatchesTitle: string;
    favoritesTitle: string;
    favoritesSub: string;
    filmLogTitle: string;
    searchPlaceholder: string;
    sortDate: string;
    sortRating: string;
    sortTitle: string;
    unrated: string;
    showingPrefix: string;
    of: string;
    tmdbHint: string;
  };
  exportModal: {
    title: string;
    sub: string;
    styleTicket: string;
    styleFilm: string;
    downloadBtn: string;
    downloading: string;
    close: string;
  };
}
