# APEX website

The public website, apexslotcarsystems.co.za: 21 pages in English, Spanish, Italian, French, German and Dutch. GitHub Pages serves `main` as it is, so what is merged into `main` is live.

## Change something

| What | Where |
|---|---|
| Words | `src/text/<language>.js`, the same keys in all six languages |
| What is on a page, which edition a feature belongs to | `build.js`, `src/structure.js` |
| Timing and Wi-Fi diagrams | `src/diagrams.js` (`src/drift.json` holds the points of one chart) |
| Colours and layout | `style.css`; the colours are the app's own, dark and light |
| Prices | None on the site until the launch in February 2027. `packages.html` lists the packages; `pricing.html` only sends old links there. The price table used before is in commit 5afc510 (`pricing.js`, `pricing-data.json`) |
| Pictures | `tools/shots.js`, below |
| Lists of templates, screens and blocks | `src/ships.json`, below. Never by hand |
| The three example clubs | `BRANDS` in `src/structure.js`, `tools/brands/` and `img/clubs/`. They don't exist, and the page says so |

Then run `node build.js` (no packages needed) and commit the pages it writes. Never edit the `.html` files: the next build overwrites them. The build stops when a language misses a text.

English is at the root, the others in `es/`, `it/`, `fr/`, `de/` and `nl/`. A visitor whose browser is in another of the six languages is offered that one; nobody is sent there by force.

Look at it with `python3 -m http.server 8765`, then open http://127.0.0.1:8765/.

## Pictures

`shots/<language>/<name>-dark.webp` and `-light.webp` come from the real app, a made-up club on the simulator. To take them again after the app changed:

```bash
# in a copy of the APEX repository: npm ci
node tools/shots.js <APEX folder> en <out folder>   # and es, it, fr, de, nl; a few names after a port take only those
python3 tools/shots-webp.py <out folder>
node build.js
```

A picture missing in a language falls back to the English one. `phone-remote` and `phone-scrut` are from November 2026 and in English only.

## What each package comes with

`src/ships.json` holds the names of every template, screen, overlay and block, asked from the app itself, per package and language. Run it again when the app ships more of them, then build:

```bash
node tools/names.js <APEX folder>
```

The numbers 46 (races), 18 (parts, overlay looks) and 130 (builder parts) are also in the texts. The app has the points tables' names in English only, so the pages describe them (`scoringP`).

## Rules

- Timing figures come from the app's timing document. Say where a figure is simulated. Timing by phone camera is marked as coming, without accuracy figures, until it has been measured.
- Don't describe how the app's code is built.
- "Keep me posted" is a plain e-mail link, with the privacy line beside it.
