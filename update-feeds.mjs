// Pulls headlines from the publisher feeds in feeds.json into data/live.json.
// Only title, link, source and date are kept. Run: node update-feeds.mjs
import fs from 'node:fs';

const cfg = JSON.parse(fs.readFileSync('feeds.json', 'utf8'));
const FILE = 'data/live.json';
const old = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { updated: '', items: [] };

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? m);
const clean = s => decode(decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const tag = (block, name) => (block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')) || [])[1] || '';

function parse(xml, feed) {
  return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || []).map(b => {
    const atom = (b.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i) || b.match(/<link[^>]*href=["']([^"']+)["']/i) || [])[1];
    const link = clean(tag(b, 'link')) || decode(atom || '');
    const when = new Date(clean(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date')));
    return { title: clean(tag(b, 'title')).slice(0, 200), link, source: feed.source, topic: feed.topic, date: isNaN(when) ? '' : when.toISOString() };
  }).filter(i => i.title && i.date && /^https?:\/\//.test(i.link));
}

const found = [];
let ok = 0;
for (const feed of cfg.feeds) {
  try {
    const res = await fetch(feed.url, { headers: { 'user-agent': 'SiteFeedReader/1.0' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const items = parse(await res.text(), feed);
    console.log(`${feed.source}: ${items.length} items`);
    found.push(...items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, cfg.perFeed));
    ok++;
  } catch (e) {
    console.log(`${feed.source}: skipped (${e.message})`);
  }
}
if (!ok) { console.log('No feed answered; keeping the old list.'); process.exit(0); }

const now = Date.now(), seen = new Set();
const items = [...found, ...old.items]
  .filter(i => { const age = now - Date.parse(i.date); if (seen.has(i.link) || age > cfg.maxDays * 864e5 || age < -864e5) return false; seen.add(i.link); return true; })
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, cfg.max);

const key = list => list.map(i => i.link + i.title).join('\n');
if (key(items) === key(old.items)) { console.log('Nothing new.'); process.exit(0); }
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(FILE, JSON.stringify({ updated: new Date().toISOString(), items }, null, 1) + '\n');
console.log(`Saved ${items.length} headlines.`);
