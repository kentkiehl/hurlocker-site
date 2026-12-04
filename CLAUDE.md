# Margo Hurlocker website — notes for Claude Code

Static GitHub Pages site for Margo C. Hurlocker (Department of Psychology, University of New Mexico), built December 2026
by duplicating the Kiehl Lab site (github.com/kentkiehl/kiehl-site), itself a copy of the Jakubzick Lab and CANlab sites
(github.com/torwager/canlab; read its `site_plan_claude.txt` for the shared design system, data schemas and pipeline).

## Decisions
- A personal academic site (brand "Margo Hurlocker"), not a replacement for the lab's own site, bhiplab.org, which is linked throughout.
  Nav: Research · Projects · Publications · Talks · News · People · About ▾ (biography & CV, resources & teaching, network, bibliometrics, about this site) · Contact.
  `treatment.html` became `projects.html` (`data/projects.json`), `media.html` became `talks.html` (still `data/media.json`),
  `about-kent.html` became `about-margo.html`. The LSRP, books, whale and donation pages were removed.
- Sources: the CV of June 2024 (publication, presentation, funding, mentoring, teaching and service sections only), the 2020 CV
  (clinical training, early positions), the UNM Psychology faculty page (Associate Professor, Logan Hall 166, email) and OpenAlex (author A5043793631).
  The 2024 source file was a promotion dossier: nothing from its teaching evaluations, review letters or narrative ratings is used, and it is not in the repository.
- Not published on purpose: grant dollar amounts, pending grants, teaching evaluations, "currently at ..." statements about former students.
- She has published as Villarosa MC (to 2017), Villarosa-Hurlocker MC (2017-2022) and Hurlocker MC. `authors` keeps the name as printed;
  `authors_short` uses "Hurlocker MC" for all three so the network and counts treat them as one person (`scripts/import_cv.py`, `AUTHOR_ALIASES` in `pipeline/build_site.py`).
  Study-team names stay in `authors` but are left out of `authors_short`. Seven consortium papers carry `"consortium": true`.
- Brand accent is turquoise (`--accent*` in app.css); amber is the activation glow. Hero = a runner on a bar crawl around a sketch map of
  Albuquerque (owner's request, Dec 2026), with beers in the bubbles; water at UNM is our addition, tying the joke to the lab's work on
  protective behavioral strategies. Stops are neighbourhoods, not named businesses (no endorsement, nothing to go stale).
- Tags: `pipeline/taxonomy.json` (addiction psychology vocabulary); first pass by title rules (`scripts/tag_by_rules.py`, `tag_source: "rules"`).
- No photos yet; initials placeholders are used. Do not download photos of people from the web; the owner supplies them.
- Visit counter and analytics are off (`goatcounterCode` and `cfAnalyticsToken` empty in config.js).

## Working
- `python3 -m pipeline.build_site`; preview with `python3 -m http.server 8765 --directory site`.
- Site address lives in pipeline/config.py, site/assets/config.js and the page heads: change with `scripts/set_site_url.py`.
- Bump `?v=` on app.css/app.js/layout.js/hero.js when they change.
