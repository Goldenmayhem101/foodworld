// Freely licensed photos (Wikimedia Commons) listed in photos.json: key -> [{src, page, author, license}].
import fs from 'node:fs';
import { esc } from './lib.mjs';

const file = new URL('./photos.json', import.meta.url);
export const PHOTOS = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
export const photo = (key, n = 0) => { const l = PHOTOS[key] || []; return l.length ? l[n % l.length] : null; };
export const sized = (p, w) => p.src.replace(/\/\d+px-/, `/${w}px-`);
export const img = (p, w = 500, eager) => p ? `<img class="ph" src="${esc(sized(p, w))}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async" onerror="this.remove()">` : '';
export const banner = (p, note = '') => p ? `<figure class="banner">${img(p, 960, true)}<figcaption>${note}Photo: <a href="${esc(p.page)}" rel="noopener" target="_blank">${esc(p.author)}</a>, ${esc(p.license)}, via Wikimedia Commons</figcaption></figure>` : '';
export function creditsPage(site, name) {
  const all = [...new Map(Object.values(PHOTOS).flat().map(p => [p.page, p])).values()];
  if (!all.length) return;
  site.out('credits/index.html', site.shell({ url: '/credits/', title: `Photo credits | ${name}`, desc: `Credits for the photos used on ${name}.`,
    body: `<div class="wrap" style="max-width:820px"><div class="crumbs"><a href="/">Home</a> / Photo credits</div><h1>Photo credits</h1><p>Photos come from Wikimedia Commons under the licences shown. They are cropped to fit the page.</p><ul class="credits">${all.map(p => `<li><a href="${esc(p.page)}" rel="noopener" target="_blank">${esc(decodeURIComponent(p.page.split('File:')[1] || 'Photo').replace(/_/g, ' '))}</a> by ${esc(p.author)}, ${esc(p.license)}</li>`).join('')}</ul></div>` }));
}
