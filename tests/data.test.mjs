import { recipes, CUISINES } from '../data/recipes.mjs';
import assert from 'node:assert/strict';
const want = { Jamaican: 8, American: 5, African: 5, Asian: 5, European: 4, Budget: 3 };
const got = {}; recipes.forEach(r => got[r.cuisine] = (got[r.cuisine] || 0) + 1);
assert.deepEqual(got, want); console.log('ok cuisine counts'); assert.equal(recipes.length, 30);
assert.equal(new Set(recipes.map(r => r.slug)).size, 30); console.log('ok unique slugs');
for (const r of recipes) {
  for (const f of ['title', 'desc', 'storage', 'safety', 'emoji']) assert.ok(r[f], r.slug + ' missing ' + f);
  assert.ok(r.steps.length >= 4 && r.ing.length >= 5, r.slug + ' too short');
  assert.ok(r.prep > 0 && r.cook > 0 && r.serves > 0, r.slug + ' times');
  for (const s of r.ing) { const p = s.split('|'); assert.ok(p.length >= 4 && p.length <= 5 && !isNaN(parseFloat(p[0])) && p[2] && p[3], r.slug + ' bad ingredient ' + s); }
  if (/chicken/.test(r.ing.join(' ')) && /chicken/i.test(r.title + r.desc)) assert.ok(/165/.test(r.safety + r.steps.join(' ')), r.slug + ' needs 165F note');
  if (/ground (beef|lamb)/.test(r.ing.join(' '))) assert.ok(/160/.test(r.safety + r.steps.join(' ')), r.slug + ' needs 160F note');
}
console.log('ok every recipe complete + safe-temperature notes'); console.log('30 recipes passed');
