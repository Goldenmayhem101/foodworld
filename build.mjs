// FoodWorld static site generator. Run: node build.mjs
import { makeSite, esc } from './lib.mjs';
import { recipes as RAW, CUISINES, EMOJI } from './data/recipes.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const ORIGIN = process.env.SITE_URL || 'https://foodworld.mannohydra.workers.dev';
const cfg = {
  root, origin: ORIGIN, name: 'FoodWorld', key: 'fw', themeColor: '#d9600f', mark: '\u{1F372}',
  logoHtml: 'Food<em>World</em>', searchPlaceholder: 'Search recipes or ingredients',
  tagline: 'Simple world recipes with honest food-safety notes.',
  disclaimer: 'Cooking times are guides; always use a food thermometer for meat, poultry and fish. Recipes list common allergens where relevant but check labels for your own needs.',
  nav: [{ href: '/recipes/', label: 'Recipes' }, { href: '/kitchen/', label: "What's in my kitchen?" }, { href: '/shopping-list/', label: 'Shopping list' }, { href: '/favorites/', label: 'Favorites' }],
  analytics: process.env.ANALYTICS || '',
};
const site = makeSite(cfg);

// parse ingredients
const recipes = RAW.map(r => ({ ...r, ing: r.ing.map(s => { const [q, u, n, k, st] = s.split('|'); return { q: parseFloat(q), u, n, k, s: st === 's' ? 1 : 0 }; }) }));
const iso = m => 'PT' + (m >= 60 ? Math.floor(m / 60) + 'H' : '') + (m % 60 ? (m % 60) + 'M' : '');
const total = r => r.prep + r.cook;
const dietLabel = r => r.tags.includes('vegan') ? 'Vegan' : r.tags.includes('vegetarian') ? 'Vegetarian' : '';
const meta = r => `<span>⏱ ${total(r)} min</span><span>\u{1F37D} Serves ${r.serves}</span>${dietLabel(r) ? `<span>\u{1F331} ${dietLabel(r)}</span>` : ''}`;

// data.js for the browser
const index = recipes.map(r => ({ slug: r.slug, title: r.title, cat: r.cuisine, url: `/recipes/${r.slug}/`, desc: r.desc, tile: r.emoji, meta: meta(r), text: r.ing.map(i => i.n + ' ' + i.k).join(' ') + ' ' + r.tags.join(' ') }));
site.out('assets/js/data.js', `window.SITE_INDEX=${JSON.stringify(index)};window.FW_RECIPES=${JSON.stringify(recipes.map(r => ({ slug: r.slug, title: r.title, cuisine: r.cuisine, serves: r.serves, ing: r.ing })))};`);

const staticCard = (r, i) => `<article class="card" data-cuisine="${r.cuisine}" data-time="${total(r)}" data-tags="${r.tags.join(' ')}" data-text="${esc(index[i].title.toLowerCase() + ' ' + index[i].text.toLowerCase())}"><button class="favbtn" data-slug="${r.slug}" aria-pressed="false"></button><div class="tile" aria-hidden="true">${r.emoji}</div><a class="cl" href="/recipes/${r.slug}/"><span class="badge">${r.cuisine}</span><h3>${esc(r.title)}</h3><p>${esc(r.desc)}</p><div class="meta">${meta(r)}</div></a></article>`;

// ---------- home
const featured = ['jamaican-rice-and-peas', 'oven-jerk-chicken', 'west-african-jollof-rice', 'classic-beef-burgers', 'chana-masala', 'shakshuka'].map(s => recipes.findIndex(r => r.slug === s));
site.out('index.html', site.shell({
  url: '/', title: 'FoodWorld: 30 world recipes, ingredient matcher and shopping list', desc: 'Cook Jamaican, American, African, Asian and European recipes. Adjust servings, find recipes from what is in your kitchen and build a shopping list.',
  body: `<section class="hero"><div class="wrap"><h1>Cook the world, <em>one pot</em> at a time</h1><p class="lead">${recipes.length} recipes with clear steps, storage tips and food-safety notes. Change the servings, save favorites and build a shopping list.</p>
<div class="searchbox"><input type="search" placeholder="Try &quot;chicken&quot;, &quot;rice&quot; or &quot;jerk&quot;" aria-label="Search recipes" autocomplete="off"><div class="qres"></div></div>
<div class="chips"><a class="btn" href="/kitchen/">What's in my kitchen?</a><a class="btn alt" href="/recipes/">Browse all recipes</a></div></div></section>
<section class="block"><div class="wrap"><h2>Cuisines</h2><div class="cuisines">${CUISINES.map(c => `<a class="cuisine" href="/recipes/?c=${c}"><span>${EMOJI[c]}</span>${c}<small>${recipes.filter(r => r.cuisine === c).length} recipes</small></a>`).join('')}</div></div></section>
<section class="block"><div class="wrap"><h2>Popular right now</h2><div class="grid">${featured.map(i => staticCard(recipes[i], i)).join('')}</div></div></section>
<section class="block hidden"><div class="wrap"><h2>Recently viewed</h2><div class="grid" id="recent"></div></div></section>`, scripts: ['/assets/js/app.js'],
}));

// ---------- recipes list
site.out('recipes/index.html', site.shell({
  url: '/recipes/', title: 'All recipes | FoodWorld', desc: 'Browse all 30 FoodWorld recipes. Filter by cuisine, diet and cooking time.',
  body: `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / Recipes</div><h1>All recipes</h1>
<div class="chips" id="cchips"><button class="chip" data-c="">All</button>${CUISINES.map(c => `<button class="chip" data-c="${c}">${EMOJI[c]} ${c}</button>`).join('')}</div>
<div class="tools"><input type="search" id="rq" placeholder="Filter by name or ingredient" aria-label="Filter recipes"><select id="rd" aria-label="Diet"><option value="">Any diet</option><option value="vegetarian">Vegetarian</option><option value="vegan">Vegan</option></select><select id="rt" aria-label="Total time"><option value="0">Any time</option><option value="30">Under 30 min</option><option value="45">Under 45 min</option><option value="60">Under 1 hour</option></select><strong id="rcount"></strong></div>
<div class="grid" id="recipe-list">${recipes.map(staticCard).join('')}</div><div id="rnone" class="empty hidden">No recipes match those filters.</div></div>`, scripts: ['/assets/js/app.js'],
}));

// ---------- recipe pages
for (const r of recipes) {
  const ld = {
    '@context': 'https://schema.org', '@type': 'Recipe', name: r.title, description: r.desc, recipeCuisine: r.cuisine === 'Budget' ? 'International' : r.cuisine, recipeCategory: 'Main course',
    prepTime: iso(r.prep), cookTime: iso(r.cook), totalTime: iso(total(r)), recipeYield: `${r.serves} servings`,
    recipeIngredient: r.ing.map(i => `${i.q} ${i.u} ${i.n}`), recipeInstructions: r.steps.map(t => ({ '@type': 'HowToStep', text: t })),
    ...(r.tags.includes('vegan') ? { suitableForDiet: 'https://schema.org/VeganDiet' } : r.tags.includes('vegetarian') ? { suitableForDiet: 'https://schema.org/VegetarianDiet' } : {}),
  };
  const related = recipes.filter(x => x.cuisine === r.cuisine && x.slug !== r.slug).slice(0, 3);
  site.out(`recipes/${r.slug}/index.html`, site.shell({
    url: `/recipes/${r.slug}/`, slug: r.slug, ogType: 'article', jsonld: ld, title: `${r.title} recipe | FoodWorld`, desc: `${r.desc} Serves ${r.serves}, ready in ${total(r)} minutes.`,
    body: `<div class="wrap" id="recipe-page" data-slug="${r.slug}"><div class="crumbs"><a href="/">Home</a> / <a href="/recipes/">Recipes</a> / <a href="/recipes/?c=${r.cuisine}">${r.cuisine}</a></div>
<div class="rhead"><div><span class="badge">${r.cuisine}</span><h1>${esc(r.title)}</h1><p class="lead">${esc(r.desc)}</p>
<div class="stats"><div><small>Prep</small><b>${r.prep} min</b></div><div><small>Cook</small><b>${r.cook} min</b></div><div><small>Total</small><b>${total(r)} min</b></div>${dietLabel(r) ? `<div><small>Diet</small><b>${dietLabel(r)}</b></div>` : ''}</div>
<div class="tools noprint"><button class="btn alt favbtn" style="position:static;width:auto;height:auto;padding:10px 16px;border-radius:12px" data-slug="${r.slug}" aria-pressed="false"></button><button class="btn" id="addshop" type="button">Add to shopping list</button><button class="btn alt" id="printbtn" type="button">Print</button></div></div></div>
<div class="cols side"><div><div class="panel"><h2>Ingredients</h2><div class="tools"><span>Servings</span><span class="stepper"><button type="button" id="servdown" aria-label="Fewer servings">−</button><output id="servout" aria-live="polite">${r.serves}</output><button type="button" id="servup" aria-label="More servings">+</button></span></div>
<ul class="ing" id="inglist">${r.ing.map(i => `<li><label><input type="checkbox"><span>${esc(`${i.q} ${i.u} ${i.n}`)}</span></label></li>`).join('')}</ul><noscript><p>Quantities shown for ${r.serves} servings.</p></noscript></div>
<div class="panel"><h2>Method</h2><ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div></div>
<aside><div class="panel"><h2>Storage</h2><p>${esc(r.storage)}</p></div><div class="note warn"><strong>Food safety</strong><br>${esc(r.safety)}</div>
${related.length ? `<div class="panel noprint"><h3>More ${r.cuisine} recipes</h3>${related.map(x => `<p><a href="/recipes/${x.slug}/">${esc(x.title)}</a></p>`).join('')}</div>` : ''}</aside></div></div>`, scripts: ['/assets/js/app.js'],
  }));
}

// ---------- kitchen matcher
site.out('kitchen/index.html', site.shell({
  url: '/kitchen/', title: "What's in my kitchen? Find recipes from your ingredients | FoodWorld", desc: 'Pick the ingredients you already have and see which FoodWorld recipes you can make, what you are missing and what is left over.',
  body: `<div class="wrap" id="kitchen"><div class="crumbs"><a href="/">Home</a> / What's in my kitchen?</div><h1>What's in my kitchen?</h1><p class="lead">Tap what you already have. Salt, pepper, oil, sugar and water are assumed. Recipes with the fewest missing items come first.</p>
<div class="panel"><div class="tools"><input type="search" id="kfilter" placeholder="Filter ingredients" aria-label="Filter ingredients"><span id="kcount"></span><button class="btn alt sm" id="kclear" type="button">Clear</button></div><div class="kchips" id="kchips"></div></div>
<h2>Matching recipes</h2><div class="match" id="kres"></div></div>`, scripts: ['/assets/js/app.js'],
}));

// ---------- shopping list, favorites
site.out('shopping-list/index.html', site.shell({
  url: '/shopping-list/', title: 'Shopping list | FoodWorld', desc: 'Your FoodWorld shopping list, saved on this device.', noindex: true,
  body: `<div class="wrap" id="shopping"><div class="crumbs"><a href="/">Home</a> / Shopping list</div><h1>Shopping list</h1><p class="muted">Saved on this device only. Pantry basics (salt, pepper, oil, water) are left off.</p>
<div class="tools noprint"><button class="btn alt sm" id="sprint" type="button">Print</button><button class="btn alt sm" id="scopy" type="button">Copy as text</button><button class="btn alt sm" id="sclear" type="button">Remove checked</button><button class="btn alt sm" id="sall" type="button">Clear all</button></div><div class="panel" id="slist"></div></div>`, scripts: ['/assets/js/app.js'],
}));
site.out('favorites/index.html', site.shell({
  url: '/favorites/', title: 'Favorite recipes | FoodWorld', desc: 'Your saved FoodWorld recipes, stored on this device.', noindex: true,
  body: `<div class="wrap"><div class="crumbs"><a href="/">Home</a> / Favorites</div><h1>Favorite recipes</h1><div class="grid" id="favs"></div></div>`, scripts: ['/assets/js/app.js'],
}));

// ---------- about, privacy, 404
const simple = (url, title, desc, html) => site.out(`${url}index.html`, site.shell({ url, title: `${title} | FoodWorld`, desc, body: `<div class="wrap" style="max-width:760px;padding-top:30px">${html}</div>` }));
simple('/about/', 'About FoodWorld', 'About FoodWorld and how its recipes are written.', `<h1>About FoodWorld</h1><p>FoodWorld is a free collection of ${recipes.length} everyday recipes from Jamaica, the United States, Africa, Asia and Europe, plus tools to scale servings, match recipes to your pantry and build a shopping list.</p><h2>How recipes are written</h2><p>Each recipe lists quantities, times, numbered steps, storage advice and a food-safety note. Safe-temperature guidance follows common public food-safety advice (for example poultry to 165°F / 74°C). Recipes are written for home cooks and are starting points: ovens, pans and ingredients vary, so use your judgement and a thermometer.</p><h2>Photos</h2><p>Recipe photos are not added yet. Pictures shown are simple icons until original or licensed photographs are available.</p><h2>Allergies</h2><p>Allergen notes are included where relevant but are not exhaustive. Always read labels and consult a professional for medical dietary needs.</p>`);
simple('/privacy/', 'Privacy', 'FoodWorld privacy information.', `<h1>Privacy</h1><p>FoodWorld does not ask you to create an account. Your favorites, shopping list, kitchen ingredients and theme choice are stored in your own browser (local storage) and are not sent to our servers.</p><p>The site may use privacy-friendly, cookieless analytics to count visits. If advertising or affiliate links are added in future, this page will be updated first.</p>`);
site.out('404.html', site.shell({ url: '/404.html', noindex: true, title: 'Page not found | FoodWorld', desc: 'Page not found.', body: `<div class="wrap" style="padding:60px 18px;text-align:center"><h1>That page is not on the menu</h1><p><a class="btn" href="/recipes/">Browse recipes</a></p></div>` }));

site.finish();
console.log(`FoodWorld: ${recipes.length} recipes, ${site.pages.length} indexable pages`);
