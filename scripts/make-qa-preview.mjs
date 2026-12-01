import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('dist/client/__qa', { recursive: true });
const widths = [320, 375, 390, 768, 1024, 1440, 1920];
await writeFile(
  'dist/client/__qa/index.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>WhatIf Lab responsive QA</title><meta name="robots" content="noindex,nofollow"></head><body style="font-family:Arial"><h1>Responsive viewport checks</h1><label for="qa-page">Page</label><select id="qa-page"><option value="/en/">Homepage</option><option value="/en/tools/compound-interest/">Calculator</option><option value="/en/compare/countries/">Country comparison</option><option value="/en/news/">News feed</option></select>${widths.map((w) => `<section><h2>${w} px viewport</h2><iframe id="viewport-${w}" title="${w} px test" src="/en/" width="${w}" height="1050" style="border:1px solid #777;display:block"></iframe></section>`).join('')}<script src="/.__qa-page.js"></script></body></html>`,
);
await writeFile(
  'dist/client/.__qa-page.js',
  `document.getElementById('qa-page').addEventListener('change',e=>{document.querySelectorAll('iframe').forEach(f=>f.src=e.target.value)});`,
);
console.log('Local QA harness prepared. It is excluded from final builds.');
