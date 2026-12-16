// Renders the automatically pulled headlines (data/live.json).
import fs from 'node:fs';
import { esc } from './lib.mjs';

const file = new URL('./data/live.json', import.meta.url);
export const live = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { updated: '', items: [] };
const day = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const row = i => `<li><a href="${esc(i.link)}" rel="noopener nofollow" target="_blank"><span class="badge">${esc(i.topic)}</span><b>${esc(i.title)}</b><small>${esc(i.source)} &middot; ${day(i.date)}</small></a></li>`;
const list = items => `<ul class="feed">${items.map(row).join('')}</ul>`;

export function liveSection(title, sub) {
  if (!live.items.length) return '';
  return `<section class="block"><div class="wrap"><div class="sh"><div><h2>${title}</h2><p>${sub}</p></div><a href="/latest/">See all <i class="icon-arrow-right" aria-hidden="true"></i></a></div>${list(live.items.slice(0, 8))}</div></section>`;
}
export function livePage(site, name, title, intro) {
  const stamp = live.updated ? `Last new item added ${day(live.updated)}, ${live.updated.slice(11, 16)} UTC.` : '';
  site.out('latest/index.html', site.shell({
    url: '/latest/', title: `${title} | ${name}`, desc: intro,
    body: `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / ${title}</div><h1>${title}</h1><p>${intro} ${stamp}</p>${live.items.length ? list(live.items) : '<div class="empty">Nothing yet.</div>'}</div>`,
  }));
}
