import { readFileSync, writeFileSync, mkdirSync } from 'fs';

const catalog = readFileSync('src/data/catalog.ts', 'utf8');
const slugs = [...catalog.matchAll(/slug:\s*'([^']+)'/g)].map(m => m[1]);
const base = 'https://calcsmart.ganesingh14.workers.dev';
const urls = ['/', ...new Set(slugs)];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `<url><loc>${base}${u.startsWith('/') ? u : '/' + u}</loc></url>`).join('\n')}
</urlset>`;

mkdirSync('public', { recursive: true });
writeFileSync('public/sitemap.xml', xml);
console.log('Sitemap created with', urls.length, 'urls');
