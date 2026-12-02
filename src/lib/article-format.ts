import { escapeHtml as e } from './math';
// Deliberately small authoring format: plain paragraphs and level-two headings.
// Raw HTML, links and scripts in editorial text are never interpreted.
export function articleBody(body: string) {
  return body
    .split(/\n\s*\n/)
    .map((block) => {
      const text = block.trim();
      return text.startsWith('## ') ? `<h2>${e(text.slice(3))}</h2>` : `<p>${e(text)}</p>`;
    })
    .join('');
}
