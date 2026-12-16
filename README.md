# FoodWorld

Static recipe site (30 recipes: Jamaican 8, American 5, African 5, Asian 5, European 4, Budget 3).
Features: search, cuisine/diet/time filters, "What's in my kitchen?" matcher, adjustable servings, shopping list,
favorites, recently viewed, print-friendly pages, light/dark mode. No frameworks, no server, no paid services.

Build: `node build.mjs` (writes all pages, sitemap.xml, robots.txt). Test: `node tests/data.test.mjs`.
Edit recipes in `data/recipes.mjs`. Shared files (lib.mjs, base.css, core.js) are copied from the owner's sites-common folder.

Outstanding: original or licensed recipe photos (icons used until then).
