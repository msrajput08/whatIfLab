import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
await mkdir('dist/client/__qa', { recursive: true });
await copyFile('node_modules/axe-core/axe.min.js', 'dist/client/__qa/axe.js');
for (const [name, file] of [
  ['homepage', 'en/index.html'],
  ['calculator', 'en/tools/compound-interest/index.html'],
  ['comparison', 'en/compare/countries/index.html'],
  ['news', 'en/news/index.html'],
]) {
  let html = await readFile('dist/client/' + file, 'utf8');
  html = html.replace(
    '</body>',
    '<section aria-label="Accessibility audit results"><h2>Automated accessibility audit</h2><button id="run-axe">Run WCAG audit</button><pre id="axe-results" role="status">Not run</pre></section><script src="/__qa/axe.js"></script><script src="/__qa/run-axe.js"></script></body>',
  );
  await writeFile(`dist/client/__qa/${name}.html`, html);
}
await writeFile(
  'dist/client/__qa/run-axe.js',
  `document.getElementById('run-axe').addEventListener('click',async()=>{const button=document.getElementById('run-axe');button.disabled=true;try{const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']},exclude:[['[aria-label="Accessibility audit results"]']]});document.getElementById('axe-results').textContent=JSON.stringify({url:location.pathname,violations:result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),passes:result.passes.length,incomplete:result.incomplete.length},null,2)}catch(e){document.getElementById('axe-results').textContent=e.message}finally{button.disabled=false}});`,
);
console.log('Four local accessibility QA pages prepared. Rebuild removes instrumentation.');
