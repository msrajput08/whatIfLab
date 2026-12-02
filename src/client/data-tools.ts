import { countries, countryName } from '../lib/i18n';
import { indicators } from '../lib/providers';
import { escapeHtml } from '../lib/math';
import { preferences, numberFormat } from './site';
const compare = document.getElementById('country-comparison') as HTMLFormElement | null;
if (compare) {
  const a = document.getElementById('compare-a') as HTMLSelectElement,
    b = document.getElementById('compare-b') as HTMLSelectElement;
  let data: any = null;
  for (const id of ['a', 'b']) {
    const filter = document.getElementById('compare-filter-' + id) as HTMLInputElement,
      select = document.getElementById('compare-' + id) as HTMLSelectElement;
    filter.addEventListener('input', () => {
      const q = filter.value.toLowerCase(),
        current = select.value;
      select.replaceChildren(
        ...countries
          .filter(
            (c) =>
              c.code === current ||
              c.name.toLowerCase().includes(q) ||
              c.code.toLowerCase().includes(q),
          )
          .map((c) => new Option(c.name, c.code)),
      );
      select.value = current;
    });
  }
  const params = new URLSearchParams(location.search);
  if (countries.some((c) => c.code === params.get('a'))) a.value = params.get('a')!;
  if (countries.some((c) => c.code === params.get('b'))) b.value = params.get('b')!;
  async function update() {
    const status = document.getElementById('compare-status')!;
    try {
      if (!data) {
        const r = await fetch('/api/countries');
        if (!r.ok)
          throw Error(
            'Updated data is unavailable; the dated default comparison above remains readable.',
          );
        data = await r.json();
      }
      document.getElementById('country-a-name')!.textContent = countryName(a.value);
      document.getElementById('country-b-name')!.textContent = countryName(b.value);
      document.getElementById('comparison-body')!.innerHTML = indicators
        .map((i) => {
          const x = data[i.id]?.rows?.find((r: any) => r.country === a.value),
            y = data[i.id]?.rows?.find((r: any) => r.country === b.value);
          const display = (r: any) =>
            r
              ? `${numberFormat(r.value, '', i.unit === 'people' ? 0 : 2)} <span class="small muted">(${r.year})</span>`
              : 'Unavailable';
          const ratio =
            x && y && x.year === y.year && y.value > 0
              ? numberFormat(x.value / y.value) + '×'
              : 'Not comparable: different years or missing data';
          return `<tr><th scope="row">${i.name}</th><td>${display(x)}</td><td>${display(y)}</td><td>${ratio}</td></tr>`;
        })
        .join('');
      const x = data['SP.POP.TOTL']?.rows?.find((r: any) => r.country === a.value),
        y = data['SP.POP.TOTL']?.rows?.find((r: any) => r.country === b.value);
      const visual = document.getElementById('comparison-visual')!;
      if (x && y && x.year === y.year) {
        const max = Math.max(x.value, y.value, 1);
        visual.innerHTML = `<div class="comparison-chart" role="img" aria-label="Population in ${x.year}. ${escapeHtml(countryName(a.value))}: ${x.value}; ${escapeHtml(countryName(b.value))}: ${y.value}"><div class="comparison-bar" style="height:${(x.value / max) * 160}px"><span>${escapeHtml(countryName(a.value))}</span></div><div class="comparison-bar" style="height:${(y.value / max) * 160}px"><span>${escapeHtml(countryName(b.value))}</span></div></div><p class="small muted">Population, ${x.year} · exact values in the table</p>`;
      } else visual.replaceChildren();
      status.textContent = `${data.mode === 'database' ? 'Cached datasets' : data.mode === 'mixed' ? 'Mixed cached and bundled datasets' : 'Bundled snapshots'}: oldest fetch ${data.fetchedAt}. Every observation retains its reference year. ${Date.now() - Date.parse(data.fetchedAt) > 8 * 86400000 ? 'Snapshot is over eight days old; upstream observations may have been revised.' : ''}`;
    } catch (e) {
      status.textContent = (e as Error).message;
    }
  }
  compare.addEventListener('submit', (e) => {
    e.preventDefault();
    void update();
  });
  document.getElementById('copy-comparison')!.addEventListener('click', async () => {
    const u = new URL(location.href);
    u.search = '';
    u.searchParams.set('a', a.value);
    u.searchParams.set('b', b.value);
    try {
      await navigator.clipboard.writeText(u.href);
      document.getElementById('compare-status')!.textContent = 'Comparison link copied.';
    } catch {
      document.getElementById('compare-status')!.textContent = u.href;
    }
  });
  void update();
}
const fxForm = document.getElementById('currency-form') as HTMLFormElement | null;
if (fxForm) {
  let data: any;
  async function update() {
    const error = document.getElementById('fx-error')!;
    try {
      if (!data) {
        const r = await fetch('/api/fx');
        if (!r.ok)
          throw Error('Updated rates are unavailable. The dated default result remains above.');
        data = await r.json();
      }
      const amount = document.getElementById('fx-amount') as HTMLInputElement,
        from = (document.getElementById('fx-from') as HTMLSelectElement).value,
        to = (document.getElementById('fx-to') as HTMLSelectElement).value;
      const value = Number(amount.value);
      if (amount.value === '' || !amount.validity.valid || !Number.isFinite(value))
        throw Error('Enter an amount from 0 to 1,000,000,000,000.');
      if (!data.rates[from] || !data.rates[to])
        throw Error('That currency is unavailable in the latest reference snapshot.');
      document.getElementById('fx-result')!.textContent = new Intl.NumberFormat(
        preferences().locale,
        { style: 'currency', currency: to, maximumFractionDigits: 2 },
      ).format((value / data.rates[from]) * data.rates[to]);
      document.getElementById('fx-date')!.textContent =
        `ECB observation ${data.date}. Fetched ${data.fetchedAt}. ${Date.now() - Date.parse(data.date) > 5 * 86400000 ? 'Older reference data; verify before use.' : 'Reference rate only, not a transaction quote.'}`;
      error.textContent = '';
    } catch (e) {
      error.textContent = (e as Error).message;
    }
  }
  fxForm.addEventListener('submit', (e) => {
    e.preventDefault();
    void update();
  });
  void update();
}
