/* Shared site script: theme, favorites, recently viewed, instant search. No dependencies. */
(function () {
  var S = window.SITE || {}, P = S.prefix || '', K = S.key || 'site';
  function get(k, d) { try { var v = localStorage.getItem(K + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(K + ':' + k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var IDX = window.SITE_INDEX || [];
  var api = { get: get, set: set, esc: esc, index: IDX, prefix: P };
  window.SiteCore = api;

  // theme
  var tb = document.getElementById('themebtn');
  function paint() { var t = document.documentElement.dataset.theme; if (tb) { tb.innerHTML = '<i class="icon-' + (t === 'dark' ? 'sun' : 'moon') + '" aria-hidden="true"></i>'; tb.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); } }
  if (tb) tb.addEventListener('click', function () { var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; set('theme', t); paint(); });
  paint();

  // mobile menu
  var mb = document.getElementById('menubtn'), dr = document.getElementById('drawer');
  if (mb && dr) mb.addEventListener('click', function () { mb.setAttribute('aria-expanded', dr.classList.toggle('on')); });
  // "/" jumps to the home page search
  document.addEventListener('keydown', function (e) { var h = document.querySelector('.hero .searchbox input'); if (e.key === '/' && h && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); h.focus(); } });

  // hero search button opens the full filtered list
  [].forEach.call(document.querySelectorAll('.sbtn'), function (b) {
    var inp = b.parentNode.querySelector('input');
    b.addEventListener('click', function () { location.href = P + b.dataset.go + (inp.value.trim() ? '?q=' + encodeURIComponent(inp.value.trim()) : ''); });
  });

  // favorites
  api.favs = function () { return get('fav', []); };
  api.toggleFav = function (slug) { var f = api.favs(), i = f.indexOf(slug); if (i < 0) f.push(slug); else f.splice(i, 1); set('fav', f); return i < 0; };
  function syncFavs() { var f = api.favs(); [].forEach.call(document.querySelectorAll('.favbtn'), function (b) { var on = f.indexOf(b.dataset.slug) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '♥' : '♡'; b.title = on ? 'Remove from favorites' : 'Save to favorites'; }); }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.favbtn'); if (!b) return; e.preventDefault(); api.toggleFav(b.dataset.slug); syncFavs(); if (api.onFavChange) api.onFavChange(); });
  api.syncFavs = syncFavs; syncFavs();

  // recently viewed
  api.recent = function () { return get('recent', []); };
  if (S.slug) { var r = api.recent().filter(function (x) { return x !== S.slug; }); r.unshift(S.slug); set('recent', r.slice(0, 8)); }

  // card builder (used by list pages)
  api.card = function (it) {
    return '<article class="card"><button class="favbtn" data-slug="' + esc(it.slug) + '" aria-pressed="false"></button>' +
      (it.tile ? '<div class="tile" style="--h:' + esc(it.hue || '') + '" aria-hidden="true"><i class="icon-' + it.tile + '"></i>' + (it.img ? '<img class="ph" src="' + esc(it.img) + '" alt="" loading="lazy">' : '') + '</div>' : '') +
      '<a class="cl" href="' + P + it.url + '"><span class="badge">' + esc(it.cat) + '</span><h3>' + esc(it.title) + '</h3><p>' + esc(it.desc || '') + '</p>' +
      (it.meta ? '<div class="meta">' + it.meta + '</div>' : '') + '</a></article>';
  };
  api.bySlug = function (s) { for (var i = 0; i < IDX.length; i++) if (IDX[i].slug === s) return IDX[i]; return null; };
  api.fill = function (el, items, emptyMsg) { if (!el) return; el.innerHTML = items.length ? items.map(api.card).join('') : '<div class="empty">' + (emptyMsg || 'Nothing here yet.') + '</div>'; syncFavs(); };
  var rc = document.getElementById('recent');
  if (rc) { var ri = api.recent().map(api.bySlug).filter(Boolean).filter(function (x) { return x.slug !== S.slug; }); if (ri.length) { rc.parentNode.classList.remove('hidden'); api.fill(rc, ri.slice(0, 4)); } }

  // instant search
  function words(s) { return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean); }
  api.search = function (q) {
    var w = words(q); if (!w.length) return [];
    return IDX.map(function (it) {
      var hay = (it.title + ' ' + it.cat + ' ' + (it.text || '')).toLowerCase(), t = it.title.toLowerCase(), sc = 0;
      for (var i = 0; i < w.length; i++) { if (hay.indexOf(w[i]) < 0) return null; sc += t.indexOf(w[i]) >= 0 ? 3 : 1; }
      return { it: it, sc: sc };
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.it; });
  };
  [].forEach.call(document.querySelectorAll('.searchbox'), function (box) {
    var inp = box.querySelector('input'), out = box.querySelector('.qres'), sel = -1, list = [];
    function show() { list = api.search(inp.value).slice(0, 8); sel = -1; if (!inp.value.trim()) { out.style.display = 'none'; return; }
      out.innerHTML = list.length ? list.map(function (it) { return '<a href="' + P + it.url + '">' + esc(it.title) + '<small>' + esc(it.cat) + '</small></a>'; }).join('') : '<a href="#" onclick="return false">No matches. Try a shorter word.</a>';
      out.style.display = 'block'; }
    inp.addEventListener('input', show);
    inp.addEventListener('keydown', function (e) { var a = out.querySelectorAll('a'); if (e.key === 'ArrowDown' && a.length) { sel = Math.min(sel + 1, a.length - 1); e.preventDefault(); } else if (e.key === 'ArrowUp' && a.length) { sel = Math.max(sel - 1, 0); e.preventDefault(); } else if (e.key === 'Enter') { var t = a[sel < 0 ? 0 : sel]; if (t && list.length) location.href = t.href; e.preventDefault(); } else if (e.key === 'Escape') { out.style.display = 'none'; return; } else return; [].forEach.call(a, function (x, i) { x.classList.toggle('sel', i === sel); }); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) out.style.display = 'none'; });
  });
})();
