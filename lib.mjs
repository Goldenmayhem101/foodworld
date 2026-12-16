// Shared build helpers (copied into each site repo). Plain Node, no dependencies.
import fs from 'node:fs';
import path from 'node:path';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function makeSite(cfg) {
  const out = (rel, text) => {
    const f = path.join(cfg.root, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  };
  const pages = [];

  function shell(o) {
    // o: {url, title, desc, body, slug, scripts, extraHead, noindex, jsonld, ogType}
    const url = o.url;
    const canon = cfg.origin + url;
    const nav = cfg.nav.map(n => `<a href="${n.href}"${(url === n.href || (n.href !== '/' && url.startsWith(n.href))) ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
    const ld = o.jsonld ? `<script type="application/ld+json">${JSON.stringify(o.jsonld).replace(/</g, '\\u003c')}</script>` : '';
    if (!o.noindex) pages.push(url);
    return `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${canon}">
${o.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:type" content="${o.ogType || 'website'}"><meta property="og:url" content="${canon}"><meta property="og:site_name" content="${esc(cfg.name)}">
<meta name="theme-color" content="${cfg.themeColor}">
<script>(function(){try{var t=JSON.parse(localStorage.getItem('${cfg.key}:theme')||'null');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()</script>
<link rel="stylesheet" href="/assets/css/theme.css"><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/site.css">
${ld}${o.extraHead || ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap bar">
<a class="logo" href="/" aria-label="${esc(cfg.name)} home"><b aria-hidden="true">${cfg.mark}</b>${cfg.logoHtml}</a>
<div class="searchbox"><input type="search" placeholder="${esc(cfg.searchPlaceholder)}" aria-label="Search ${esc(cfg.name)}" autocomplete="off"><div class="qres" role="listbox"></div></div>
<nav class="main" aria-label="Main">${nav}</nav>
<button class="iconbtn" id="themebtn" type="button" aria-label="Switch theme"></button>
</div></header>
<main id="main">
${o.body}
</main>
<footer class="foot"><div class="wrap">
<p><strong>${esc(cfg.name)}</strong> &mdash; ${esc(cfg.tagline)}</p>
<p>${cfg.disclaimer}</p>
<p><a href="/about/">About</a> &middot; <a href="/privacy/">Privacy</a> &middot; <a href="/sitemap.xml">Sitemap</a></p>
<p>&copy; 2026 ${esc(cfg.name)}</p>
</div></footer>
<script>window.SITE={key:'${cfg.key}',prefix:'',slug:${o.slug ? JSON.stringify(o.slug) : 'null'}};</script>
<script src="/assets/js/data.js"></script>
<script src="/assets/js/core.js"></script>
${(o.scripts || []).map(s => `<script src="${s}"></script>`).join('\n')}
${cfg.analytics || ''}
</body>
</html>
`;
  }

  function finish() {
    out('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(u => `<url><loc>${cfg.origin}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
    out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${cfg.origin}/sitemap.xml\n`);
  }
  return { out, shell, finish, pages };
}
