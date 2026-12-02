import type { APIRoute } from 'astro';
import { tools } from '../lib/tools';
import { policies } from '../lib/policies';
export const GET: APIRoute = ({ site }) => {
  const paths = [
    'en/',
    'en/tools/',
    'en/compare/countries/',
    'en/compare/world/',
    'en/explainers/',
    'en/currency/',
    'en/data-sources/',
    ...Object.keys(policies).map((s) => `en/${s}/`),
    ...tools.map((t) => `en/tools/${t.slug}/`),
    ...[...new Set(tools.map((t) => t.category))].map(
      (c) => `en/category/${c.toLowerCase().replaceAll(' ', '-')}/`,
    ),
  ];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${site}${p}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
