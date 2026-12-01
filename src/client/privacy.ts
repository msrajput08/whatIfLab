import { onCLS, onINP, onLCP } from 'web-vitals';
import { preferences } from './site';
type Choice = { analytics: boolean; advertising: boolean; version: 1 };
let configuration: any = null,
  started = false,
  adLoaded = false;
function choice(): Choice {
  try {
    return (
      JSON.parse(localStorage.getItem('whatif.consent') || 'null') || {
        analytics: false,
        advertising: false,
        version: 1,
      }
    );
  } catch {
    return { analytics: false, advertising: false, version: 1 };
  }
}
function session() {
  try {
    let s = JSON.parse(sessionStorage.getItem('whatif.session') || 'null');
    if (!s || Date.now() - s.at > 30 * 60000) s = { id: crypto.randomUUID(), at: Date.now() };
    s.at = Date.now();
    sessionStorage.setItem('whatif.session', JSON.stringify(s));
    return s.id;
  } catch {
    return crypto.randomUUID();
  }
}
export async function record(event: string, value = 0) {
  if (!choice().analytics || !configuration?.analytics) return;
  const p = preferences();
  try {
    await fetch('/api/events', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: crypto.randomUUID(),
        session: session(),
        consent: true,
        event,
        value,
        path: location.pathname,
        country: p.country,
        locale: p.locale,
      }),
    });
  } catch {}
}
function start() {
  if (started || !choice().analytics || !configuration?.analytics) return;
  started = true;
  void record(location.pathname.includes('/embed/') ? 'embed_view' : 'page_view');
  try {
    const last = Number(localStorage.getItem('whatif.lastvisit') || 0);
    if (!last || Date.now() - last > 30 * 60000) {
      void record('session_start');
      if (last) void record('return_visit');
    }
    localStorage.setItem('whatif.lastvisit', String(Date.now()));
  } catch {}
  onCLS((m) => void record('CLS', m.value));
  onINP((m) => void record('INP', m.value));
  onLCP((m) => void record('LCP', m.value));
}
function stopAds() {
  document.querySelectorAll('[data-ad-placement]').forEach((x) => {
    x.replaceChildren();
    (x as HTMLElement).hidden = true;
  });
}
function loadAds() {
  if (
    adLoaded ||
    !choice().advertising ||
    !configuration?.ads ||
    (navigator as any).globalPrivacyControl
  )
    return;
  const ads = configuration.ads;
  adLoaded = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads.publisher}`;
  document.head.append(script);
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const host = entry.target as HTMLElement;
        const ins = document.createElement('ins');
        ins.className = 'adsbygoogle';
        ins.style.display = 'block';
        ins.dataset.adClient = ads.publisher;
        ins.dataset.adSlot = host.dataset.slot;
        ins.dataset.adFormat = 'auto';
        ins.dataset.fullWidthResponsive = 'true';
        host.append(ins);
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      }
    },
    { rootMargin: '200px' },
  );
  for (const p of ads.placements) {
    const host = document.querySelector<HTMLElement>(`[data-ad-placement="${p.id}"]`);
    if (!host || !/^\d{5,20}$/.test(p.slot)) continue;
    host.hidden = false;
    host.dataset.slot = p.slot;
    const label = document.createElement('p');
    label.textContent = 'Advertisement';
    label.className = 'small muted';
    host.append(label);
    observer.observe(host);
  }
}
function loadCmp() {
  if (!configuration?.ads || !choice().advertising || (navigator as any).globalPrivacyControl)
    return;
  if (!document.getElementById('google-cmp')) {
    const s = document.createElement('script');
    s.id = 'google-cmp';
    s.async = true;
    s.src = `https://fundingchoicesmessages.google.com/i/${configuration.ads.publisher}?ers=1`;
    document.head.append(s);
  }
  let attempts = 0;
  const timer = setInterval(() => {
    const api = (window as any).__tcfapi;
    if (typeof api === 'function') {
      clearInterval(timer);
      api('addEventListener', 2, (tc: any, success: boolean) => {
        if (
          !success ||
          tc?.cmpStatus !== 'loaded' ||
          !['tcloaded', 'useractioncomplete'].includes(tc.eventStatus)
        )
          return;
        const allowed =
          tc.vendor?.consents?.[755] && [1, 3, 4].every((id) => tc.purpose?.consents?.[id]);
        if (allowed) loadAds();
        else {
          stopAds();
          // Vendor code cannot be unloaded reliably. Reload after a CMP withdrawal.
          if (adLoaded) location.reload();
        }
      });
    } else if (++attempts >= 100) clearInterval(timer);
  }, 200);
}
const dialog = document.getElementById('privacy-dialog') as HTMLDialogElement | null;
const banner = document.getElementById('privacy-banner');
function openPrivacy() {
  if (!dialog) return;
  const c = choice();
  (document.getElementById('consent-analytics') as HTMLInputElement).checked = c.analytics;
  (document.getElementById('consent-ads') as HTMLInputElement).checked = c.advertising;
  dialog.showModal();
}
document
  .querySelectorAll('[data-open-privacy]')
  .forEach((b) => b.addEventListener('click', openPrivacy));
document.getElementById('privacy-close')?.addEventListener('click', () => dialog?.close());
function save(c: Choice) {
  const previous = choice();
  try {
    localStorage.setItem('whatif.consent', JSON.stringify(c));
  } catch {
    const s = document.getElementById('privacy-status');
    if (s) s.textContent = 'Storage is blocked; optional measurement and advertising stay off.';
    return;
  }
  if (banner) banner.hidden = true;
  dialog?.close();
  if (previous.analytics && !c.analytics) {
    sessionStorage.removeItem('whatif.session');
    localStorage.removeItem('whatif.lastvisit');
  }
  if (previous.advertising && !c.advertising) {
    stopAds();
    location.reload();
    return;
  }
  start();
  loadCmp();
}
document
  .getElementById('privacy-reject')
  ?.addEventListener('click', () => save({ analytics: false, advertising: false, version: 1 }));
document.getElementById('privacy-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  save({
    analytics: (document.getElementById('consent-analytics') as HTMLInputElement).checked,
    advertising:
      (document.getElementById('consent-ads') as HTMLInputElement).checked &&
      !(navigator as any).globalPrivacyControl,
    version: 1,
  });
});
document.addEventListener('whatif-event', (event) => void record((event as CustomEvent).detail));
fetch('/api/config')
  .then((r) => (r.ok ? r.json() : null))
  .then((c) => {
    if (location.pathname.includes('/embed/')) c = { analytics: false, ads: null };
    configuration = c;
    if (!c) return;
    const adOption = document.getElementById('advertising-option');
    if (adOption) (adOption as HTMLElement).hidden = !c.ads;
    try {
      if (banner)
        banner.hidden = !!localStorage.getItem('whatif.consent') || (!c.analytics && !c.ads);
    } catch {}
    start();
    loadCmp();
  })
  .catch(() => {});
