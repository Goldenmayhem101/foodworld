// Shared build helpers (copied into each site repo). Plain Node, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { adHtml, adsPrivacy, writeAdsTxt } from './ads.mjs';
import { pathToFileURL } from 'node:url';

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
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?${cfg.fonts}&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/vendor/lucide.css">
<link rel="stylesheet" href="/assets/css/theme.css"><link rel="stylesheet" href="/assets/css/base.css"><link rel="stylesheet" href="/assets/css/site.css">
${ld}${o.extraHead || ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap bar">
<a class="logo" href="/" aria-label="${esc(cfg.name)} home"><b aria-hidden="true"><i class="icon-${cfg.icon}"></i></b><span>${cfg.logoHtml}</span></a>
<nav class="main" aria-label="Main">${nav}</nav>
<div class="searchbox"><i class="icon-search" aria-hidden="true"></i><input type="search" placeholder="Search" aria-label="Search ${esc(cfg.name)}" autocomplete="off"><div class="qres" role="listbox"></div></div>
<button class="iconbtn" id="themebtn" type="button" aria-label="Switch theme"></button>
<button class="iconbtn" id="menubtn" type="button" aria-label="Open menu" aria-expanded="false"><i class="icon-menu" aria-hidden="true"></i></button>
</div><nav class="drawer" id="drawer" aria-label="Menu">${nav}</nav></header>
<main id="main">
${o.body}${url === '/privacy/' && adsPrivacy ? `<div class="wrap" style="max-width:760px">${adsPrivacy}</div>` : ''}
</main>
${o.noindex ? '' : adHtml()}
<footer class="foot"><div class="wrap">
<div class="fg">
<div><a class="logo" href="/"><b aria-hidden="true"><i class="icon-${cfg.icon}"></i></b><span>${cfg.logoHtml}</span></a><p style="max-width:36ch;margin:0">${esc(cfg.tagline)}</p></div>
<div><h5>Explore</h5><ul>${cfg.nav.map(n => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}</ul></div>
<div><h5>Site</h5><ul><li><a href="/about/">About</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="/credits/">Photo credits</a></li><li><a href="/sitemap.xml">Sitemap</a></li></ul></div>
</div>
<div class="legal"><p>${cfg.disclaimer}</p><span>&copy; 2026 ${esc(cfg.name)}</span></div>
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
    writeAdsTxt(pathToFileURL(cfg.root + path.sep));
    out('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(u => `<url><loc>${cfg.origin}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
    out('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${cfg.origin}/sitemap.xml\n`);
  }
  return { out, shell, finish, pages };
}
