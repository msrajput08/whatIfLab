import countries from './countries.json';
export { countries };
export const shells = ['en', 'es', 'fr', 'de', 'hi', 'ar'] as const;
export type ShellLocale = (typeof shells)[number];
export const languageCodes =
  'aa ab ae af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu'.split(
    ' ',
  );
export const messages: Record<ShellLocale, Record<string, string>> = {
  en: {
    home: 'Discover',
    tools: 'All tools',
    news: 'WhatIf Live',
    compare: 'Compare countries',
    search: 'Search tools and topics',
    settings: 'Edition & language',
    global: 'Global edition',
    explore: 'Explore by topic',
    method: 'Methodology',
    calculate: 'Calculate',
    reset: 'Reset',
    results: 'Your results',
    save: 'Save preferences',
    close: 'Close',
    country: 'News edition',
    language: 'Interface language',
    currency: 'Display currency',
    units: 'Measurement system',
    privacy: 'Privacy',
    about: 'About',
    sources: 'Data sources',
    share: 'Share result',
    copy: 'Copy link',
    download: 'Download CSV',
  },
  es: {
    home: 'Descubrir',
    tools: 'Herramientas',
    news: 'WhatIf Live',
    compare: 'Comparar países',
    search: 'Buscar herramientas y temas',
    settings: 'Edición e idioma',
    global: 'Edición global',
    explore: 'Explorar por tema',
    method: 'Metodología',
    calculate: 'Calcular',
    reset: 'Restablecer',
    results: 'Tus resultados',
    save: 'Guardar preferencias',
    close: 'Cerrar',
    country: 'Edición de noticias',
    language: 'Idioma de la interfaz',
    currency: 'Moneda',
    units: 'Sistema de medidas',
    privacy: 'Privacidad',
    about: 'Acerca de',
    sources: 'Fuentes de datos',
    share: 'Compartir resultado',
    copy: 'Copiar enlace',
    download: 'Descargar CSV',
  },
  fr: {
    home: 'Découvrir',
    tools: 'Outils',
    news: 'WhatIf Live',
    compare: 'Comparer les pays',
    search: 'Rechercher des outils et sujets',
    settings: 'Édition et langue',
    global: 'Édition mondiale',
    explore: 'Explorer par thème',
    method: 'Méthodologie',
    calculate: 'Calculer',
    reset: 'Réinitialiser',
    results: 'Vos résultats',
    save: 'Enregistrer',
    close: 'Fermer',
    country: 'Édition des actualités',
    language: 'Langue de l’interface',
    currency: 'Devise',
    units: 'Système de mesure',
    privacy: 'Confidentialité',
    about: 'À propos',
    sources: 'Sources',
    share: 'Partager',
    copy: 'Copier le lien',
    download: 'Télécharger CSV',
  },
  de: {
    home: 'Entdecken',
    tools: 'Werkzeuge',
    news: 'WhatIf Live',
    compare: 'Länder vergleichen',
    search: 'Werkzeuge und Themen suchen',
    settings: 'Ausgabe und Sprache',
    global: 'Globale Ausgabe',
    explore: 'Themen entdecken',
    method: 'Methodik',
    calculate: 'Berechnen',
    reset: 'Zurücksetzen',
    results: 'Ihre Ergebnisse',
    save: 'Speichern',
    close: 'Schließen',
    country: 'Nachrichtenausgabe',
    language: 'Sprache der Oberfläche',
    currency: 'Währung',
    units: 'Maßsystem',
    privacy: 'Datenschutz',
    about: 'Über uns',
    sources: 'Datenquellen',
    share: 'Ergebnis teilen',
    copy: 'Link kopieren',
    download: 'CSV herunterladen',
  },
  hi: {
    home: 'खोजें',
    tools: 'सभी टूल',
    news: 'WhatIf Live',
    compare: 'देशों की तुलना',
    search: 'टूल और विषय खोजें',
    settings: 'संस्करण और भाषा',
    global: 'वैश्विक संस्करण',
    explore: 'विषय के अनुसार खोजें',
    method: 'गणना की विधि',
    calculate: 'गणना करें',
    reset: 'रीसेट करें',
    results: 'आपके परिणाम',
    save: 'सेटिंग सहेजें',
    close: 'बंद करें',
    country: 'समाचार संस्करण',
    language: 'इंटरफ़ेस की भाषा',
    currency: 'मुद्रा',
    units: 'मापन प्रणाली',
    privacy: 'गोपनीयता',
    about: 'हमारे बारे में',
    sources: 'डेटा स्रोत',
    share: 'परिणाम साझा करें',
    copy: 'लिंक कॉपी करें',
    download: 'CSV डाउनलोड करें',
  },
  ar: {
    home: 'اكتشف',
    tools: 'جميع الأدوات',
    news: 'WhatIf Live',
    compare: 'مقارنة البلدان',
    search: 'ابحث عن أدوات ومواضيع',
    settings: 'الإصدار واللغة',
    global: 'الإصدار العالمي',
    explore: 'استكشف حسب الموضوع',
    method: 'المنهجية',
    calculate: 'احسب',
    reset: 'إعادة تعيين',
    results: 'نتائجك',
    save: 'حفظ التفضيلات',
    close: 'إغلاق',
    country: 'إصدار الأخبار',
    language: 'لغة الواجهة',
    currency: 'العملة',
    units: 'نظام القياس',
    privacy: 'الخصوصية',
    about: 'عن الموقع',
    sources: 'مصادر البيانات',
    share: 'مشاركة النتيجة',
    copy: 'نسخ الرابط',
    download: 'تنزيل CSV',
  },
};
export function translate(locale: string, key: string) {
  return messages[locale as ShellLocale]?.[key] ?? messages.en[key] ?? key;
}
export function countryName(code: string, locale = 'en') {
  if (code === 'GLOBAL') return translate(locale, 'global');
  try {
    return new Intl.DisplayNames(locale, { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}
export function validCountry(code: string) {
  return code === 'GLOBAL' || countries.some((c) => c.code === code);
}
export type Preferences = {
  country: string;
  locale: ShellLocale;
  currency: string;
  units: 'metric' | 'imperial';
  newsLanguage: string;
  timeZone: string;
};
export function initialPreferences(): Preferences {
  return {
    country: 'GLOBAL',
    locale: 'en',
    currency: 'USD',
    units: 'metric',
    newsLanguage: 'all',
    timeZone: 'UTC',
  };
}
export function normalizePreferences(input: Partial<Preferences>): Preferences {
  const p = initialPreferences();
  if (input.country && validCountry(input.country)) p.country = input.country;
  if (shells.includes(input.locale as ShellLocale)) p.locale = input.locale!;
  if (input.currency && Intl.supportedValuesOf('currency').includes(input.currency))
    p.currency = input.currency;
  if (input.units === 'imperial') p.units = 'imperial';
  if (input.newsLanguage === 'all' || languageCodes.includes(input.newsLanguage || ''))
    p.newsLanguage = input.newsLanguage!;
  try {
    if (input.timeZone) {
      new Intl.DateTimeFormat('en', { timeZone: input.timeZone });
      p.timeZone = input.timeZone;
    }
  } catch {}
  return p;
}
