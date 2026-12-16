/* FoodWorld page scripts: recipe scaling, recipe filters, kitchen matcher, shopping list, favorites page. */
(function () {
  var C = window.SiteCore, R = window.FW_RECIPES || [], esc = C.esc;
  var PL = { cup: 'cups', clove: 'cloves', sprig: 'sprigs', stalk: 'stalks', can: 'cans', slice: 'slices', leaf: 'leaves', fillet: 'fillets', bunch: 'bunches' };
  function fmt(q) {
    if (q == null) return '';
    var w = Math.floor(q + 1e-9), f = q - w, fr = [[0.125, '1/8'], [0.25, '1/4'], [0.333, '1/3'], [0.375, '3/8'], [0.5, '1/2'], [0.667, '2/3'], [0.75, '3/4'], [0.875, '7/8']];
    if (f < 0.06) return String(w || 0);
    if (f > 0.94) return String(w + 1);
    var best = null, bd = 9; fr.forEach(function (p) { var d = Math.abs(f - p[0]); if (d < bd) { bd = d; best = p[1]; } });
    if (bd > 0.05) return String(Math.round(q * 10) / 10);
    return (w ? w + ' ' : '') + best;
  }
  function unitFor(u, q) { if (q > 1.0001) { var p = u.split(' '); if (PL[p[0]]) { p[0] = PL[p[0]]; return p.join(' '); } } return u; }
  function line(i, f) { var q = i.q * f; return fmt(q) + ' ' + unitFor(i.u, q) + ' ' + i.n; }
  function bySlug(s) { for (var i = 0; i < R.length; i++) if (R[i].slug === s) return R[i]; return null; }
  var SL = { get: function () { return C.get('shop', []); }, set: function (v) { C.set('shop', v); } };

  // ---- recipe page
  var rp = document.getElementById('recipe-page');
  if (rp) {
    var rec = bySlug(rp.dataset.slug), serv = rec.serves, out = document.getElementById('servout'), list = document.getElementById('inglist');
    function paint() { out.textContent = serv; var f = serv / rec.serves; [].forEach.call(list.children, function (li, i) { li.querySelector('span').textContent = line(rec.ing[i], f); }); }
    document.getElementById('servdown').onclick = function () { if (serv > 1) { serv--; paint(); } };
    document.getElementById('servup').onclick = function () { if (serv < 24) { serv++; paint(); } };
    document.getElementById('addshop').onclick = function () {
      var L = SL.get(), f = serv / rec.serves;
      rec.ing.forEach(function (i) { if (i.s) return; var q = i.q * f, hit = null; L.forEach(function (x) { if (x.k === i.k && x.u === i.u) hit = x; }); if (hit) hit.q += q; else L.push({ k: i.k, n: i.n, u: i.u, q: q, done: 0, r: rec.title }); });
      SL.set(L); var b = document.getElementById('addshop'); b.textContent = 'Added ✓ View list'; b.onclick = function () { location.href = '/shopping-list/'; };
    };
    document.getElementById('printbtn').onclick = function () { window.print(); };
    paint();
  }

  // ---- recipes list filters
  var rl = document.getElementById('recipe-list');
  if (rl) {
    var cards = [].slice.call(rl.children), st = { c: '', d: '', t: 0, q: '' }, qs = new URLSearchParams(location.search);
    st.c = qs.get('c') || ''; st.q = qs.get('q') || '';
    var qi = document.getElementById('rq'), ds = document.getElementById('rd'), ts = document.getElementById('rt'), count = document.getElementById('rcount');
    qi.value = st.q;
    function apply() {
      var n = 0, w = st.q.toLowerCase().split(/\s+/).filter(Boolean);
      cards.forEach(function (el) {
        var ok = (!st.c || el.dataset.cuisine === st.c) && (!st.d || (' ' + el.dataset.tags + ' ').indexOf(' ' + st.d + ' ') >= 0 || (st.d === 'vegetarian' && el.dataset.tags.indexOf('vegan') >= 0 && el.dataset.tags.indexOf('vegan-option') < 0)) && (!st.t || +el.dataset.time <= st.t) && w.every(function (x) { return el.dataset.text.indexOf(x) >= 0; });
        el.classList.toggle('hidden', !ok); if (ok) n++;
      });
      count.textContent = n + (n === 1 ? ' recipe' : ' recipes'); document.getElementById('rnone').classList.toggle('hidden', n > 0);
      [].forEach.call(document.querySelectorAll('#cchips .chip'), function (c) { c.classList.toggle('on', c.dataset.c === st.c); });
    }
    [].forEach.call(document.querySelectorAll('#cchips .chip'), function (c) { c.onclick = function () { st.c = c.dataset.c; apply(); }; });
    qi.oninput = function () { st.q = qi.value; apply(); }; ds.onchange = function () { st.d = ds.value; apply(); }; ts.onchange = function () { st.t = +ts.value; apply(); };
    apply();
  }

  // ---- what's in my kitchen
  var kp = document.getElementById('kitchen');
  if (kp) {
    var keys = {}; R.forEach(function (r) { r.ing.forEach(function (i) { if (!i.s) keys[i.k] = (keys[i.k] || 0) + 1; }); });
    var all = Object.keys(keys).sort(), sel = C.get('kitchen', []), chips = document.getElementById('kchips'), res = document.getElementById('kres'), fi = document.getElementById('kfilter');
    function draw() {
      var q = fi.value.toLowerCase();
      chips.innerHTML = all.filter(function (k) { return !q || k.indexOf(q) >= 0; }).map(function (k) { return '<button type="button" class="kchip' + (sel.indexOf(k) >= 0 ? ' on' : '') + '" data-k="' + esc(k) + '" aria-pressed="' + (sel.indexOf(k) >= 0) + '">' + esc(k) + '</button>'; }).join('');
      document.getElementById('kcount').textContent = sel.length ? sel.length + ' selected' : 'None selected yet';
      if (!sel.length) { res.innerHTML = '<div class="empty">Pick the ingredients you have and matching recipes will appear here.</div>'; return; }
      var rows = R.map(function (r) {
        var ks = {}; r.ing.forEach(function (i) { if (!i.s) ks[i.k] = i.n; });
        var need = Object.keys(ks), have = need.filter(function (k) { return sel.indexOf(k) >= 0; }), miss = need.filter(function (k) { return sel.indexOf(k) < 0; }), extra = sel.filter(function (k) { return !ks[k]; });
        return { r: r, have: have, miss: miss, extra: extra, total: need.length };
      }).filter(function (x) { return x.have.length > 0; }).sort(function (a, b) { return a.miss.length - b.miss.length || b.have.length - a.have.length; });
      res.innerHTML = rows.length ? rows.slice(0, 24).map(function (x) {
        var pct = Math.round(100 * x.have.length / x.total);
        return '<div class="mcard"><h3><a href="/recipes/' + x.r.slug + '/">' + esc(x.r.title) + '</a></h3><span class="badge">' + esc(x.r.cuisine) + '</span><div class="bar2" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
          '<div><span class="ok">You have ' + x.have.length + ' of ' + x.total + '</span>' + (x.miss.length ? ' &middot; <span class="miss">Missing: ' + x.miss.map(esc).join(', ') + '</span>' : ' &middot; <span class="ok">You can make this now (plus pantry basics)</span>') + '</div>' +
          (x.extra.length ? '<div class="xtra">Not used here: ' + x.extra.map(esc).join(', ') + '</div>' : '') + '</div>';
      }).join('') : '<div class="empty">No recipe uses those ingredients yet. Try adding more.</div>';
    }
    chips.onclick = function (e) { var b = e.target.closest('.kchip'); if (!b) return; var k = b.dataset.k, i = sel.indexOf(k); if (i < 0) sel.push(k); else sel.splice(i, 1); C.set('kitchen', sel); draw(); };
    fi.oninput = draw; document.getElementById('kclear').onclick = function () { sel = []; C.set('kitchen', sel); draw(); }; draw();
  }

  // ---- shopping list
  var sp = document.getElementById('shopping');
  if (sp) {
    var box = document.getElementById('slist');
    function sdraw() {
      var L = SL.get();
      box.innerHTML = L.length ? '<ul class="slist" style="list-style:none;padding:0;margin:0">' + L.map(function (x, i) { return '<li><label style="display:flex;gap:10px;align-items:center;flex:1;font-weight:400"><input type="checkbox" data-i="' + i + '"' + (x.done ? ' checked' : '') + '><span>' + fmt(x.q) + ' ' + esc(unitFor(x.u, x.q)) + ' ' + esc(x.n) + ' <small style="color:var(--muted)">(' + esc(x.r) + ')</small></span></label><button class="rm noprint" data-rm="' + i + '" aria-label="Remove">✕</button></li>'; }).join('') + '</ul>' : '<div class="empty">Your list is empty. Open a recipe and choose "Add to shopping list".</div>';
    }
    box.onchange = function (e) { var i = e.target.dataset.i; if (i == null) return; var L = SL.get(); L[i].done = e.target.checked ? 1 : 0; SL.set(L); sdraw(); };
    box.onclick = function (e) { var i = e.target.dataset.rm; if (i == null) return; var L = SL.get(); L.splice(i, 1); SL.set(L); sdraw(); };
    document.getElementById('sclear').onclick = function () { SL.set(SL.get().filter(function (x) { return !x.done; })); sdraw(); };
    document.getElementById('sall').onclick = function () { if (confirm('Remove everything from your shopping list?')) { SL.set([]); sdraw(); } };
    document.getElementById('sprint').onclick = function () { window.print(); };
    document.getElementById('scopy').onclick = function () { var t = SL.get().map(function (x) { return '- ' + fmt(x.q) + ' ' + unitFor(x.u, x.q) + ' ' + x.n; }).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { document.getElementById('scopy').textContent = 'Copied ✓'; }, function () { prompt('Copy your list:', t); }); };
    sdraw();
  }

  // ---- favorites page
  var fp = document.getElementById('favs');
  if (fp) {
    function fdraw() { var items = C.favs().map(C.bySlug).filter(Boolean); C.fill(fp, items, 'No favorites yet. Tap the heart on any recipe to save it here.'); }
    C.onFavChange = fdraw; fdraw();
  }
})();
