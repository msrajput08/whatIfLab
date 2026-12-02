import { bySlug, calculate, defaults } from '../lib/tools';
import { escapeHtml } from '../lib/math';
import type { InputValues, Result } from '../lib/types';
import { preferences, numberFormat } from './site';
const root = document.querySelector<HTMLElement>('[data-tool]');
if (root) {
  const tool = bySlug.get(root.dataset.tool!)!;
  document
    .getElementById('open-share')
    ?.addEventListener('click', () =>
      document.dispatchEvent(new CustomEvent('whatif-event', { detail: 'share' })),
    );
  for (const id of ['download-csv', 'download-image'])
    document
      .getElementById(id)
      ?.addEventListener('click', () =>
        document.dispatchEvent(new CustomEvent('whatif-event', { detail: 'download' })),
      );
  const form = document.getElementById('calculator-form') as HTMLFormElement;
  let values = defaults(tool),
    result: Result;
  let measurement = 'metric';
  let sharedCurrency: string | null = null;
  let sharedError = '';
  const factors: Record<string, { factor: number; unit: string }> = {
    km: { factor: 0.62137119223733, unit: 'mi' },
    m: { factor: 3.2808398950131, unit: 'ft' },
    kg: { factor: 2.2046226218488, unit: 'lb' },
    L: { factor: 0.26417205235815, unit: 'US gal' },
    'km/h': { factor: 0.62137119223733, unit: 'mph' },
    'm/s': { factor: 3.2808398950131, unit: 'ft/s' },
  };
  const fmt = (value: number, unit: string | undefined, digits: number | undefined) => {
    if (unit === 'currency' && sharedCurrency) {
      return new Intl.NumberFormat(preferences().locale, {
        style: 'currency',
        currency: sharedCurrency,
        maximumFractionDigits: digits ?? 2,
      }).format(value);
    }
    return numberFormat(value, unit || '', digits ?? 2);
  };
  function writeInputs() {
    tool.fields.forEach((f) => {
      const el = form.elements.namedItem(f.key) as HTMLInputElement;
      const factor = measurement === 'imperial' ? factors[f.unit || ''] : undefined;
      el.value =
        typeof values[f.key] === 'number'
          ? String(
              factor
                ? Number((Number(values[f.key]) * factor.factor).toPrecision(12))
                : values[f.key],
            )
          : String(values[f.key]);
      if (el.type === 'number') {
        el.step = factor ? 'any' : String(f.step ?? 'any');
        if (f.min !== undefined) el.min = String(f.min * (factor?.factor || 1));
        if (f.max !== undefined) el.max = String(f.max * (factor?.factor || 1));
      }
      const label = document.querySelector(`[data-unit-for="${f.key}"]`);
      if (label)
        label.textContent = `(${f.unit === 'currency' ? sharedCurrency || preferences().currency : factor?.unit || f.unit})`;
    });
  }
  function draw() {
    result = calculate(tool, values);
    document.getElementById('calculation-error')!.textContent = '';
    document.getElementById('result-metrics')!.innerHTML = result.metrics
      .map((m) => {
        const c = measurement === 'imperial' ? factors[m.unit || ''] : undefined;
        const val = c ? m.value * c.factor : m.value,
          unit = c?.unit || m.unit;
        return `<div class="metric"><span class="metric-label">${escapeHtml(m.label)}</span><span class="metric-value">${escapeHtml(fmt(val, unit, m.digits))} ${unit && unit !== 'currency' ? `<span class="metric-unit">${escapeHtml(unit)}</span>` : ''}</span></div>`;
      })
      .join('');
    document.getElementById('result-note')!.textContent = result.note || '';
    const chart = document.getElementById('result-chart')!;
    chart.replaceChildren();
    if (result.series?.length) {
      const series = result.series,
        max = Math.max(...series.map((x) => x.value), 1),
        len = series.length;
      const points = series
        .map((p, i) => `${20 + (i / Math.max(1, len - 1)) * 340},${130 - (p.value / max) * 110}`)
        .join(' ');
      chart.innerHTML = `<svg viewBox="0 0 380 150" role="img" aria-label="${escapeHtml(tool.title)} scenario chart. Exact values in the table below."><path d="M20 15V130H360" stroke="#8ca5be" fill="none"/><polyline points="${points}" fill="none" stroke="#1259b5" stroke-width="3"/></svg><details><summary>View chart values</summary><div class="table-wrap"><table><caption>Scenario values</caption><thead><tr><th scope="col">Point</th><th scope="col">Value</th></tr></thead><tbody>${series.map((p) => `<tr><th scope="row">${escapeHtml(p.label)}</th><td>${escapeHtml(fmt(p.value, 'currency', 2))}</td></tr>`).join('')}</tbody></table></div></details>`;
    }
  }
  function readInputs() {
    const next: InputValues = {};
    for (const f of tool.fields) {
      const raw = (form.elements.namedItem(f.key) as HTMLInputElement).value;
      const factor = measurement === 'imperial' ? factors[f.unit || ''] : undefined;
      next[f.key] =
        raw === ''
          ? ''
          : f.type === 'date' || f.type === 'select'
            ? raw
            : Number(raw) / (factor?.factor || 1);
    }
    calculate(tool, next);
    values = next;
  }
  function run() {
    try {
      readInputs();
      draw();
      updateShare();
    } catch (e) {
      document.getElementById('calculation-error')!.textContent = (e as Error).message;
      document.getElementById('result-metrics')!.innerHTML =
        '<p>Correct the highlighted input message to calculate a new result.</p>';
      document.getElementById('result-chart')!.replaceChildren();
    }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run();
    if (!document.getElementById('calculation-error')!.textContent)
      document.dispatchEvent(new CustomEvent('whatif-event', { detail: 'tool_complete' }));
  });
  form.addEventListener('reset', (e) => {
    e.preventDefault();
    values = defaults(tool);
    sharedCurrency = null;
    writeInputs();
    draw();
  });
  let timer: ReturnType<typeof setTimeout>;
  form.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, 220);
  });
  document.addEventListener('preferences-changed', () => {
    measurement = preferences().units;
    sharedCurrency = null;
    writeInputs();
    draw();
  });
  measurement = preferences().units;
  try {
    if (location.hash.startsWith('#s=')) {
      const raw = location.hash.slice(3);
      if (raw.length > 4096) throw Error('Shared scenario is too large.');
      const obj = JSON.parse(
        new TextDecoder().decode(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))),
      );
      calculate(tool, obj.inputs);
      values = obj.inputs;
      if (
        typeof obj.currency === 'string' &&
        Intl.supportedValuesOf('currency').includes(obj.currency)
      )
        sharedCurrency = obj.currency;
    }
  } catch {
    sharedError = 'The shared scenario is invalid. Default values are shown.';
  }
  writeInputs();
  draw();
  if (sharedError) document.getElementById('calculation-error')!.textContent = sharedError;
  const sharePanel = document.getElementById('share-panel')!;
  document.getElementById('open-share')!.addEventListener('click', () => {
    sharePanel.hidden = !sharePanel.hidden;
    updateShare();
  });
  function shareUrl() {
    const u = new URL(location.href);
    u.hash = '';
    u.search = '';
    if ((document.getElementById('include-inputs') as HTMLInputElement).checked) {
      readInputs();
      u.hash =
        's=' +
        btoa(
          String.fromCharCode(
            ...new TextEncoder().encode(
              JSON.stringify({
                inputs: values,
                currency: sharedCurrency || preferences().currency,
              }),
            ),
          ),
        );
    }
    return u.href;
  }
  function updateShare() {
    try {
      (document.getElementById('whatsapp-share') as HTMLAnchorElement).href =
        'https://wa.me/?text=' + encodeURIComponent(`${tool.title} · WhatIf Lab ${shareUrl()}`);
    } catch {}
  }
  document.getElementById('include-inputs')!.addEventListener('change', updateShare);
  document.getElementById('copy-result')!.addEventListener('click', async () => {
    const status = document.getElementById('share-status')!;
    try {
      await navigator.clipboard.writeText(shareUrl());
      status.textContent = 'Link copied.';
    } catch {
      status.textContent = 'Could not copy automatically. ' + shareUrl();
    }
  });
  document.getElementById('native-share')!.addEventListener('click', async () => {
    const s = document.getElementById('share-status')!;
    try {
      if (navigator.share) await navigator.share({ title: tool.title, url: shareUrl() });
      else {
        await navigator.clipboard.writeText(shareUrl());
        s.textContent = 'Device sharing is unavailable. Link copied.';
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError')
        s.textContent = 'Sharing was unavailable. Use Copy link.';
    }
  });
  function download(blob: Blob, name: string) {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  document.getElementById('download-csv')!.addEventListener('click', () => {
    try {
      readInputs();
      draw();
      const safe = (x: unknown) => '"' + String(x).replace(/"/g, '""') + '"';
      const rows = [
        ['WhatIf Lab', tool.title],
        ['Kind', tool.kind],
        ['Currency', sharedCurrency || preferences().currency],
        ['Method', tool.method],
        ['Assumptions', tool.assumptions],
        ['Input', 'Value'],
        ...Object.entries(values),
        ['Result', 'Value', 'Unit'],
        ...result.metrics.map((m) => [m.label, m.value, m.unit || '']),
      ];
      download(
        new Blob(['\uFEFF' + rows.map((r) => r.map(safe).join(',')).join('\r\n')], {
          type: 'text/csv;charset=utf-8',
        }),
        `${tool.slug}.csv`,
      );
    } catch (e) {
      document.getElementById('calculation-error')!.textContent = (e as Error).message;
    }
  });
  document.getElementById('download-image')!.addEventListener('click', () => {
    try {
      readInputs();
      draw();
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 700;
      const g = c.getContext('2d')!;
      g.fillStyle = '#eef4fb';
      g.fillRect(0, 0, 1200, 700);
      g.fillStyle = '#1259b5';
      g.fillRect(0, 0, 1200, 10);
      g.font = 'bold 34px Arial';
      g.fillText('WhatIf Lab', 60, 80);
      g.fillStyle = '#182330';
      g.font = 'bold 43px Georgia';
      g.fillText(tool.title, 60, 155, 1080);
      result.metrics.slice(0, 3).forEach((m, i) => {
        g.font = '24px Arial';
        g.fillStyle = '#40566e';
        g.fillText(m.label, 60, 225 + i * 120, 1060);
        g.font = 'bold 44px Arial';
        g.fillStyle = '#1259b5';
        g.fillText(
          fmt(m.value, m.unit, m.digits) + (m.unit && m.unit !== 'currency' ? ' ' + m.unit : ''),
          60,
          278 + i * 120,
          1060,
        );
      });
      g.font = '20px Arial';
      g.fillStyle = '#566575';
      g.fillText(
        'User-provided scenario · assumptions and full methodology on the tool page',
        60,
        640,
        1080,
      );
      c.toBlob((blob) => {
        if (blob) download(blob, `${tool.slug}-result.png`);
      }, 'image/png');
    } catch (e) {
      document.getElementById('calculation-error')!.textContent = (e as Error).message;
    }
  });
  document.getElementById('print-result')!.addEventListener('click', () => window.print());
}
