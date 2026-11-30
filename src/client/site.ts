import {
  countries,
  countryName,
  initialPreferences,
  normalizePreferences,
  translate,
  shells,
  type Preferences,
  validCountry,
  languageCodes,
} from '../lib/i18n';
export function preferences(): Preferences {
  try {
    const stored = normalizePreferences(
      JSON.parse(localStorage.getItem('whatif.preferences') || '{}'),
    );
    const routeLocale = location.pathname.match(/^\/(es|fr|de|hi|ar)\/$/)?.[1];
    return routeLocale ? { ...stored, locale: routeLocale as Preferences['locale'] } : stored;
  } catch {
    return initialPreferences();
  }
}
export function numberFormat(value: number, unit = '', digits = 2) {
  const p = preferences();
  return new Intl.NumberFormat(p.locale, {
    maximumFractionDigits: digits,
    ...(unit === 'currency' ? { style: 'currency', currency: p.currency } : {}),
  }).format(value);
}
function apply() {
  const p = preferences();
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = translate(p.locale, el.dataset.i18n!);
    el.lang = p.locale;
    el.dir = p.locale === 'ar' ? 'rtl' : 'ltr';
  });
  document.documentElement.dir = p.locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = p.locale;
  const notice = document.getElementById('locale-notice');
  if (notice) notice.hidden = p.locale === 'en';
  const querySettings = new URLSearchParams(location.search);
  const explicitCountry = location.pathname.includes('/news/')
    ? querySettings.get('country')
    : null;
  const explicitLanguage = location.pathname.includes('/news/')
    ? querySettings.get('language')
    : null;
  const currentCountry =
    explicitCountry && validCountry(explicitCountry) ? explicitCountry : p.country;
  const currentLanguage =
    explicitLanguage && (explicitLanguage === 'all' || languageCodes.includes(explicitLanguage))
      ? explicitLanguage
      : p.newsLanguage;
  const edition = document.getElementById('edition-label');
  if (edition) edition.textContent = countryName(currentCountry, p.locale);
  const language = document.getElementById('language-label');
  if (language)
    language.textContent =
      new Intl.DisplayNames(p.locale, { type: 'language' }).of(p.locale) || p.locale;
  const query = document.getElementById('global-query') as HTMLInputElement | null;
  if (query) query.placeholder = translate(p.locale, 'search');
  document.querySelectorAll<HTMLTimeElement>('time[datetime]').forEach((t) => {
    const d = new Date(t.dateTime);
    if (Number.isFinite(+d))
      t.textContent = new Intl.DateTimeFormat(p.locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: p.timeZone,
      }).format(d);
  });
  document.querySelectorAll<HTMLAnchorElement>('a[href^="/en/news/"]').forEach((a) => {
    if (a.getAttribute('href')?.includes('/story/')) return;
    const u = new URL(a.href);
    u.searchParams.set('country', currentCountry);
    u.searchParams.set('language', currentLanguage);
    a.href = u.pathname + u.search;
  });
  document.dispatchEvent(new CustomEvent('preferences-changed', { detail: p }));
}
const dialog = document.getElementById('preferences-dialog') as HTMLDialogElement | null;
const form = document.getElementById('preferences-form') as HTMLFormElement | null;
function openSettings() {
  if (!dialog || !form) return;
  const p = preferences();
  for (const [k, v] of Object.entries(p)) {
    const el = form.elements.namedItem(k) as HTMLSelectElement | null;
    if (el) el.value = v;
  }
  dialog.showModal();
}
document.getElementById('open-settings')?.addEventListener('click', openSettings);
document.getElementById('footer-settings')?.addEventListener('click', openSettings);
document.getElementById('close-settings')?.addEventListener('click', () => dialog?.close());
document.getElementById('country-filter')?.addEventListener('input', (e) => {
  const q = (e.target as HTMLInputElement).value.toLowerCase();
  const list = document.getElementById('country') as HTMLSelectElement;
  const selected = list.value;
  list.replaceChildren(
    ...[{ code: 'GLOBAL', name: 'Global edition' }, ...countries]
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.code === selected,
      )
      .map((c) => new Option(c.code === 'GLOBAL' ? c.name : `${c.name} (${c.code})`, c.code)),
  );
  list.value = selected;
});
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  const p = normalizePreferences(values);
  try {
    localStorage.setItem('whatif.preferences', JSON.stringify(p));
  } catch {
    document.getElementById('preferences-status')!.textContent =
      'This browser blocked storage. Preferences could not be saved.';
    return;
  }
  dialog?.close();
  const routeLocale = location.pathname.match(/^\/(es|fr|de|hi|ar)\/$/)?.[1];
  if (routeLocale && routeLocale !== p.locale) {
    location.assign(`/${p.locale}/`);
    return;
  }
  apply();
  if (location.pathname.includes('/news/')) {
    const url = new URL(location.href);
    url.searchParams.set('country', p.country);
    url.searchParams.set('language', p.newsLanguage);
    location.assign(url);
  }
});
let stored = false;
try {
  stored = !!localStorage.getItem('whatif.preferences');
} catch {}
if (!stored) {
  const loc = navigator.language.split('-')[0];
  const defaultLocale = shells.includes(loc as any) ? loc : 'en';
  try {
    localStorage.setItem(
      'whatif.preferences',
      JSON.stringify({
        ...initialPreferences(),
        locale: defaultLocale,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    );
  } catch {}
}
apply();
const search = document.getElementById('search-page-input') as HTMLInputElement | null;
if (search) {
  const q = new URLSearchParams(location.search).get('q') || '';
  search.value = q;
  const update = () => {
    const value = search.value.trim().toLocaleLowerCase();
    let count = 0;
    document.querySelectorAll<HTMLElement>('[data-search]').forEach((a) => {
      const show = a.dataset.search!.includes(value);
      a.hidden = !show;
      if (show) count++;
    });
    const status = document.getElementById('search-status');
    if (status) status.textContent = `${count} matching tools`;
  };
  search.addEventListener('input', update);
  update();
}
