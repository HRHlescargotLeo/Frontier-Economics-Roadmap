# Frontier Economics website roadmap — prototypes

Clickable prototypes of improvements to frontier-economics.com, in two tabs: seven big improvements (plus one separate project) and twenty quick wins, shaped around Frontier's digital strategy (four priorities: visibility and authority, client growth infrastructure, evidence-led, simplify how we work).

- **Live:** https://hrhlescargotleo.github.io/Frontier-Economics-Roadmap/
- **Scope boundary:** nothing here redesigns the FE Facelift components (homepage banner, featured items, accordion, image and text, people profile, people directory). The prototypes link to them instead. Building the Facelift people directory is shown as a separate project (`pages/experts.html`).

## Big improvements (tab 1)

1. **Talk to the right person** — `pages/contact.html`, `pages/expertise.html?id=energy|competition`
2. **Find any piece of Frontier thinking** — `pages/insights.html`, `pages/search.html`, `pages/article.html`
3. **Proof, not prose** — `pages/credentials.html`, `pages/case-study.html`
4. **A home for each big question** — `pages/topics.html`, `pages/topic.html?id=north-sea`, `pages/report.html`, `pages/model.html?id=comet`
5. **Stay close to Frontier** — `pages/subscribe.html`, `pages/events.html`
6. **Ask Frontier** — `pages/ask.html`, plus "Ask about this article" on `pages/article.html`
7. **Know what's working** — `pages/insight.html`

Separate project: **Find the right expert** — `pages/experts.html` (links to the Facelift directory and profile designs)

Behaviour for 6, 7, the separate project, QW19 and QW20 is in `js/strategy.js`. Each proposal panel ends with a "Digital strategy" line naming the priority and scorecard measure it supports.

## Quick wins (tab 2)

`quick-wins.html` is the overview; each quick win is a standalone page in `qw/` (QW1 to QW20), mostly showing Today next to Proposed.

Requirements (R-numbers mapped to the idea numbers in the opportunities review) are in `requirements/requirements.md`. New components are shown once in `modules/library.html`.

## Building

```
node build-includes.js && node validate.js
```

`src/` is the source; the build writes `docs/` (with an empty `.nojekyll`) and resolves `<!-- @@include -->` and `~/` paths. `validate.js` checks tag balance, inline handlers and internal links.

## Publishing on GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, Branch: **main**, folder **/docs**. The site appears at the live address above a minute or so after each push.

## Design layer

All structure lives in `css/base.css` and `css/components.css`. Frontier's look is applied entirely in `css/theme.css`, using the design system tokens: delete that file (and `js/photos.js`) and the pack returns to the greyscale version. Oswald and Roboto Condensed stand in for Frontier's licensed display and label faces (Steelfish / Knockout); Roboto is the real body face.

## Photography

`js/photos.js` hotlinks Frontier's own images from frontier-economics.com/media and applies each one only after it loads; anywhere they can't be reached (including the Claude artifact preview) the illustrated brand-colour placeholders stay. Photography © Frontier Economics. Note that this repository and its Pages site are public.

## Data

`js/data.js` holds the prototype content. Titles, people, roles and recent dates come from frontier-economics.com as seen on 1 October 2026. Older dates, all credentials, upcoming events, office details outside London and anything in [brackets] are illustrative.
