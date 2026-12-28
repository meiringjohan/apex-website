#!/usr/bin/env node
'use strict';
// Builds the website: node build.js. Words are in src/text/<language>.js, the rest in src/ (README.md).
// The pages it writes are committed, because GitHub Pages serves the repository as it is.
const fs = require('fs'), path = require('path');
const S = require('./src/structure'), D = require('./src/diagrams');
const SITE = 'https://' + fs.readFileSync(path.join(__dirname, 'CNAME'), 'utf8').trim();
const TEXT = Object.fromEntries(S.LANGS.map((l) => [l, fs.existsSync(path.join(__dirname, 'src/text', l + '.js')) ? require('./src/text/' + l) : null]).filter(([, t]) => t));
const LANGS = Object.keys(TEXT);

// ---- every language has the same keys, list lengths, "a|b" parts, {placeholders} and tags as English
const bad = [];
const marks = (s) => (s.match(/\{[a-z0-9_]+\}|<\/?[a-z]+|\|/g) || []).sort().join(' ');
function same(a, b, at, l) {
  if (typeof a === 'string') { if (typeof b !== 'string' || !b.trim()) bad.push(`${l}: ${at} missing`); else if (marks(a) !== marks(b)) bad.push(`${l}: ${at} marks differ`); return; }
  if (!b || Array.isArray(a) !== Array.isArray(b)) { bad.push(`${l}: ${at} missing`); return; }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!(k in a)) bad.push(`${l}: ${at}${k} not in English`); else same(a[k], b[k], `${at}${k}.`, l); }
}
for (const l of LANGS) if (l !== 'en') same(TEXT.en, TEXT[l], '', l);
S.SECTIONS.forEach((s, i) => { const n = TEXT.en.features.secs[i].items.length, m = s.tags.split(' ').length; if (n !== m) bad.push(`features ${s.id}: ${n} items, ${m} tags`); });
if (bad.length) { console.error(bad.slice(0, 60).join('\n')); process.exit(1); }

// ---- helpers
const esc = (s) => String(s).replace(/&(?!#|\w+;)/g, '&amp;').replace(/"/g, '&quot;');
const plain = (s) => esc(s.replace(/<[^>]+>/g, ''));
const list = (a, c = 'ticks') => `<ul class="${c}">${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const table = (head, rows, c = '') => `<div class="scroll"><table class="${c}"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => (i ? `<td${head[i] ? ` data-l="${plain(head[i])}"` : ''}><span>${x}</span></td>` : `<th scope="row">${x}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const MAIL = (T) => `mailto:info@apexslotcarsystems.co.za?subject=${encodeURIComponent('Keep me posted on APEX')}`;
const missing = new Set();

function page(T, name, addon) {
  const l = T.lang, ui = T.ui, deep = !!addon, up = (deep ? '../' : '') + (l === 'en' ? '' : '../'), here = deep ? '../' : '';
  const file = addon ? `add-ons/${addon}.html` : `${name}.html`;
  const link = (p) => here + p;
  const url = (lang) => `${SITE}/${lang === 'en' ? '' : lang + '/'}${file === 'index.html' ? '' : file}`;
  const toLang = (lang) => up + (lang === 'en' ? '' : lang + '/') + file;

  /** A picture of the app: the light and the dark one, whichever the page is showing. */
  const shot = (n, cls = '', cap = true, eager = false) => {
    const kind = n.startsWith('phone-') ? 'phone' : /^(race-screen|screen-2|lane-screen|overlay|overlay-studio|screen-signin|track-call)$/.test(n) ? 'tv' : 'desk';
    const [w, h] = kind === 'phone' ? [390, 780] : kind === 'tv' ? [1280, 720] : [1280, 800];
    const src = (t) => [l, 'en'].map((x) => `shots/${x}/${n}-${t}.webp`).find((f) => fs.existsSync(path.join(__dirname, f)));
    const d = src('dark'), g = src('light') || d;
    if (!d) { missing.add(`${l}: ${n}`); return ''; }
    const img = (f, c) => `<img${c ? ` class="${c}"` : ''} src="${up}${f}" alt="${plain(T.shots[n])}" width="${w}" height="${h}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
    return `<figure class="shot ${kind} ${cls}"><button type="button" data-lightbox aria-label="${plain(ui.enlarge)}: ${plain(T.shots[n])}">${d === g ? img(d, '') : img(d, 'on-dark') + img(g, 'on-light')}</button>${cap ? `<figcaption>${cap === true ? T.shots[n] : cap}</figcaption>` : ''}</figure>`;
  };
  const A = T.addon.a, addName = (a) => A[a][0];
  const cx = { T, ui, l, link, up, shot, addName, keep: (c = 'btn') => `<a class="${c}" href="${MAIL(T)}">${ui.keep}</a>` };
  const body = addon ? addonPage(cx, addon) : VIEWS[name](cx);
  const title = addon ? `${addName(addon)} · APEX Race Control` : T[name === 'index' ? 'home' : name].title;
  const desc = addon ? A[addon][1] : T[name === 'index' ? 'home' : name].desc;
  const nav = [['features', ui.features], ['timing', ui.timing], ['screens', ui.screens], ['phone', ui.phone], ['hardware', ui.hardware], ['pricing', ui.pricing]];
  const a = (p, t) => `<a href="${link(p + '.html')}"${p === name && !addon ? ' aria-current="page"' : ''}>${t}</a>`;
  const adds = (xs) => xs.map((x) => `<a href="${link(`add-ons/${x}.html`)}"${x === addon ? ' aria-current="page"' : ''}>${addName(x)}</a>`).join('');
  const langs = LANGS.map((x) => `<a href="${toLang(x)}" hreflang="${x}" lang="${x}" data-lang="${x}"${x === l ? ' aria-current="true"' : ''}>${TEXT[x].name}</a>`).join('');
  const prices = name === 'pricing' || addon;
  return [file, `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${plain(desc)}">
<link rel="canonical" href="${url(l)}">
${LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${url(x)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url('en')}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${plain(desc)}"><meta property="og:url" content="${url(l)}"><meta property="og:image" content="${SITE}/img/splash.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#0a0c0f">
<link rel="icon" href="${up}img/favicon.png">
<link rel="preload" href="${up}fonts/Saira.woff2" as="font" type="font/woff2" crossorigin>
<script>(function(d){var t;try{t=localStorage.getItem('apex-look')}catch(e){}d.dataset.look=t||'auto';d.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'})(document.documentElement)</script>
<link rel="stylesheet" href="${up}style.css">
<script src="${up}site.js" defer></script>${prices ? `\n<script src="${up}pricing.js" defer></script>` : ''}
</head>
<body${prices ? ` data-free="${plain(ui.free)}" data-per-year="${plain(T.pricing.perYear)}" data-save="${plain(T.pricing.save)}" data-tba="${plain(T.pricing.clubPrice)}" data-zar="${plain(T.pricing.zar)}"` : ''} data-close="${plain(ui.close)}">
<a class="skip" href="#main">${ui.skip}</a>
<div class="suggest" hidden data-suggest='${JSON.stringify(Object.fromEntries(LANGS.filter((x) => x !== l).map((x) => [x, [TEXT[x].ui.suggest, TEXT[x].ui.suggestGo, TEXT[x].ui.close]]))).replace(/'/g, '&#39;')}'></div>
<header class="top"><div class="wrap bar">
<a class="brand" href="${link('index.html')}"><img src="${up}img/logo-white.png" alt="" class="on-dark" height="34"><img src="${up}img/logo-light.png" alt="" class="on-light" height="34"><span>APEX <b>Race Control</b></span></a>
<nav id="nav" class="nav" aria-label="${ui.menu}">${nav.map(([p, t]) => a(p, t)).join('')}
<details class="dd"><summary${addon ? ' class="cur"' : ''}>${ui.addons}</summary><div class="dd-menu"><span>${ui.forHome}</span>${adds(S.HOME_ADDONS)}<span>${ui.forClub}</span>${adds(S.CLUB_ADDONS)}</div></details>
${a('faq', ui.faq)}</nav>
<div class="tools">
<details class="dd right"><summary aria-label="${ui.language}: ${T.name}">${l.toUpperCase()}</summary><div class="dd-menu">${langs}</div></details>
<details class="dd right"><summary aria-label="${ui.look}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" class="fill"/></svg></summary><div class="dd-menu">${['auto', 'light', 'dark'].map((x) => `<button type="button" data-look="${x}">${ui[x]}</button>`).join('')}</div></details>
<button type="button" class="burger" aria-controls="nav" aria-expanded="false" aria-label="${ui.menu}"><i></i><i></i><i></i></button>
</div></div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap foot">
<div><b class="f-brand">APEX Race Control</b><p>${T.home.tagline}</p><p>${cx.keep('')}</p></div>
<nav aria-label="${ui.menu}">${a('index', ui.home)}${nav.map(([p, t]) => a(p, t)).join('')}${a('faq', ui.faq)}${a('contact', ui.contact)}</nav>
<nav class="f-lang" aria-label="${ui.language}">${langs}</nav>
<p class="small">© APEX Slotcar Systems. ${ui.legal}</p>
</div></footer>
</body>
</html>
`];
}

// ---- the pages
const split = (text, pic, flip = '') => `<section class="wrap split ${flip}"><div class="words">${text}</div><div class="pics">${pic}</div></section>`;
const head = (h1, lead, more = '') => `<section class="wrap head"><h1>${h1}</h1><p class="lead">${lead}</p>${more}</section>`;
const VIEWS = {
  index({ T, ui, link, shot, keep }) { const h = T.home, dec = (s) => (T.lang === 'en' ? s : s.replace('.', ','));
    const lines = h.iN; const go = (p, t) => `<p><a class="go" href="${link(p)}">${t}</a></p>`;
    return `<section class="hero"><div class="wrap"><div class="lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><h1>${h.h1}</h1><p class="lead">${h.lead}</p>
<p class="cta">${keep()}<a class="btn quiet" href="${link('features.html')}">${ui.all}</a></p><p class="small"><b>${h.when}.</b> ${h.note}</p>
<div class="stagepics">${shot('race-screen', 'hero-tv', false, true)}${shot('phone-live', 'hero-phone', false, true)}</div>
<ul class="facts">${h.facts.map((f) => `<li>${f}</li>`).join('')}</ul></div></section>
<section class="wrap split time-t"><div class="words"><h2>${h.tH}</h2><p>${h.tP}</p>${go('timing.html', h.tCta)}</div>
<div class="board" role="img" aria-label="${plain(h.tRaw)} ${dec('6.018')} s. ${plain(h.tOk)} ${dec('6.000')} s."><div class="raw"><span>${h.tRaw}</span><b>${dec('6.018')}</b></div><div class="ok"><span>${h.tOk}</span><b>${dec('6.000')}</b></div></div></section>
${split(`<h2>${h.bH}</h2><p>${h.bP}</p>${list(h.bL)}`, shot('stages') + shot('make-mine', 'over'), 'flip')}
${split(`<h2>${h.iH}</h2><p>${h.iP}</p>${list(h.iL)}<p class="small">${lines}</p>`, shot('import'))}
${split(`<h2>${h.rH}</h2><p>${h.rP}</p>`, shot('race-control') + shot('phone-race-control', 'over'), 'flip')}
<section class="wrap band"><div class="words"><h2>${h.pH}</h2><p>${h.pP}</p>${go('phone.html', h.pCta)}</div><div class="phones">${['phone-hub', 'phone-live', 'phone-results', 'phone-signin'].map((n) => shot(n)).join('')}</div></section>
<section class="wrap band"><div class="words"><h2>${h.sH}</h2><p>${h.sP}</p></div><div class="cards3">${['screen-builder', 'lane-screen', 'overlay-studio'].map((n, i) => { const [t, p] = h.sCards[i].split('|'); return `<article>${shot(n, '', false)}<h3>${t}</h3><p>${p}</p></article>`; }).join('')}</div>${go('screens.html', h.sCta)}</section>
<section class="wrap split hs"><div class="words"><h2>${h.wH}</h2><p>${h.wP}</p><p class="small">${h.wNote}</p></div>${D.hotspot(T)}</section>
<section class="wrap band"><h2>${h.eH}</h2><div class="eds"><article><h3>Home</h3><p>${h.eHome}</p></article><article><h3>Club</h3><p>${h.eClub}</p></article></div>${go('pricing.html', h.eCta)}</section>
<section class="wrap band langs"><h2>${h.lH}</h2><p>${h.lP}</p><p class="lang-row">${LANGS.map((x) => `<span lang="${x}">${TEXT[x].name}</span>`).join('')}</p></section>`; },

  features({ T, ui, link, shot, addName }) { const f = T.features;
    const tag = (t) => { const add = (a) => `<a href="${link(`add-ons/${a}.html`)}">${addName(a)}</a>`;
      if (t === 'b') return ['home club', f.both]; if (t === 'c') return ['club', f.club]; if (t === 'most') return ['add', f.most]; if (t === 'plus') return ['add', f.plus];
      if (t.startsWith('h:')) return ['club add', f.withHome.replace('{0}', add(t.slice(2)))]; return ['add', add(t)]; };
    return head(f.h1, f.lead) + `<div class="wrap filter" role="group" aria-label="${ui.features}">${[['all', f.filterAll], ['home', f.filterHome], ['club', f.filterClub], ['add', f.filterAdd]].map(([k, t], i) => `<button type="button" data-filter="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
<nav class="wrap jump" aria-label="${ui.features}">${S.SECTIONS.map((s, i) => `<a href="#${s.id}">${f.secs[i].h}</a>`).join('')}</nav>
${S.SECTIONS.map((s, i) => { const tags = s.tags.split(' '); return `<section class="wrap fsec" id="${s.id}"><div class="fh"><h2>${f.secs[i].h}</h2>${s.shot ? shot(s.shot) : ''}</div><div class="flist">${f.secs[i].items.map((x, k) => { const [n, d] = x.split('|'), [c, w] = tag(tags[k]); return `<article data-in="${c}"><h3>${n}</h3><p>${d}</p><p class="tag">${w}</p></article>`; }).join('')}</div></section>`; }).join('\n')}`; },

  timing({ T, link }) { const t = T.timing, sec = (h, p, b, n = '') => `<section class="wrap tsec"><h2>${h}</h2>${p ? `<p>${p}</p>` : ''}${b}${n ? `<p class="small">${n}</p>` : ''}</section>`; void link;
    return head(t.h1, t.lead) + sec(t.clockH, t.clockP, D.clocks(T), t.clockNote)
+ `<section class="wrap tsec"><h2>${t.tryH}</h2><p>${t.tryP}</p><div class="try" data-try data-fast="${t.tryFast}" data-slow="${t.trySlow}"><div class="try-in"><label>${t.tryErr}<output data-o="err"></output><input type="range" min="-50" max="50" value="30" data-i="err"></label><label>${t.tryLap}<output data-o="lap"></output><input type="range" min="30" max="150" value="60" data-i="lap"></label></div><div class="board"><div class="raw"><span>${t.trySays}</span><b data-o="raw">6.018</b></div><div class="ok"><span>${t.tryApex}</span><b data-o="ok">6.000</b></div></div><p>${t.tryHeat} <b data-o="heat"></b></p></div></section>`
+ sec(t.msgH, t.msgP, D.messages(T)) + sec(t.chH, '', D.charts(T) + list(t.chL), t.chNote) + sec(t.exH, t.exP, table(t.exCols, t.exRows, 'sums wide')) + sec(t.smH, t.smP, D.same(T))
+ `<section class="wrap grid2 tsec"><div><h2>${t.acH}</h2><p>${t.acP}</p>${table(t.acCols, t.acRows)}</div><div><h2>${t.teH}</h2><p>${t.teP}</p>${table(t.teCols, t.teRows)}<p class="small">${t.teNote}</p></div></section>`
+ sec(t.rkH, t.rkP, table(t.rkCols, t.rkRows, 'wide'), t.rkNote) + `<section class="wrap grid2 tsec"><div><h2>${t.plH}</h2><p>${t.plP}</p>${list(t.plL)}</div><div><h2>${t.enH}</h2>${list(t.enL)}</div></section>`; },

  screens({ T, link, shot }) { const s = T.screens;
    return head(s.h1, s.lead) + split(`<h2>${s.rH}</h2><p>${s.rP}</p>${list(s.rL)}`, shot('race-screen'))
+ `<section class="wrap band"><div class="words"><h2>${s.mH}</h2><p>${s.mP}</p></div><div class="cards3">${['screen-builder', 'screen-2', 'lane-screen'].map((n, i) => shot(n, '', s.mCaps[i])).join('')}</div><p><a class="go" href="${link('add-ons/screen-studio.html')}">Screen Studio</a></p></section>`
+ split(`<h2>${s.bH}</h2><p>${s.bP}</p>${list(s.bL)}<p><a class="go" href="${link('add-ons/broadcast-studio.html')}">Broadcast Studio</a></p>`, shot('overlay-studio', '', s.bCaps[0]) + shot('overlay-builder', '', s.bCaps[1]), 'flip')
+ split(`<h2>${s.sH}</h2><p>${s.sP}</p><p><a class="go" href="${link('add-ons/stream-overlay.html')}">Stream Overlay</a></p>`, shot('overlay')); },

  phone({ T, shot }) { const p = T.phone;
    return head(p.h1, p.lead) + `<div class="wrap pgrid">${p.blocks.map(([k, h, d, l]) => `<article>${shot(S.PHONE_SHOTS[k], '', false)}<div><h2>${h}</h2><p>${d}</p>${list(l)}</div></article>`).join('')}</div>`; },

  hardware({ T, shot }) { const h = T.hardware;
    return head(h.h1, h.lead) + `<section class="wrap tsec"><h2>${h.lcH}</h2>${table(h.lcCols, h.lcRows)}</section>` + split(`<h2>${h.trH}</h2>${list(h.trL)}`, shot('hardware'))
+ `<section class="wrap tsec"><h2>${h.coH}</h2>${table(h.coCols, h.coRows)}<p class="small">${h.coNote}</p></section><section class="wrap split hs"><div class="words"><h2>${h.wiH}</h2><p>${h.wiP}</p></div>${D.hotspot(T)}</section>`; },

  pricing({ T, ui, link, keep, addName }) { const p = T.pricing, m = (k, t) => `<span data-price="${k}" data-term="${t}"></span>`, two = (k, t, y, b) => `${m(k, t)} <small>(<span data-price="${k}" data-term="${t}" data-mode="per_year"></span>)</small>${b ? `<small class="save-line" data-pack="${k}" data-years="${y}"></small>` : ''}`;
    const row = (a) => { const k = S.priceKey(a); return [`<a href="${link(`add-ons/${a}.html`)}">${addName(a)}</a>`, m(k, '1y'), two(k, '2y', 2), two(k, '3y', 3)]; }, cols = (n) => [n, p.c1, p.c2, p.c3];
    return head(p.h1, p.lead, `<p class="small">${p.soon}</p><p class="cur" role="group" aria-label="${ui.currency}"><button type="button" data-currency-btn="USD">USD</button><button type="button" data-currency-btn="ZAR">ZAR</button></p>`)
+ `<section class="wrap eds"><article><h2>Home</h2><p class="price">${ui.free}</p><p>${p.home}</p><p data-price-html="${esc(p.homeAdd)}"></p>${keep()}</article><article><h2>Club</h2><p class="price" data-price="club_base" data-mode="per_year">${p.clubPrice}</p><p><b>${p.trial}</b></p><p>${p.club}</p>${keep()}</article></section>
<section class="wrap tsec"><h2>${p.incH}</h2>${table(['', 'Home', 'Club'], p.rows, 'wide')}</section>
<section class="wrap tsec"><h2>${p.addH}</h2><h3>${ui.forHome}</h3>${table(cols(''), [...S.HOME_ADDONS.map(row), ['Home Complete', m('home_complete', '1y'), two('home_complete', '2y', 2), two('home_complete', '3y', 3)]], 'money wide')}<h3>${ui.forClub}</h3>${table(cols(''), S.CLUB_ADDONS.map(row), 'money wide')}</section>
<section class="wrap tsec"><h2>${p.buH}</h2><p>${p.buP}</p>${table(cols(''), S.BUNDLES.map(([n, k, inc]) => [`${n}<small>${inc.map(addName).join(', ')}</small>`, `${m(k, '1y')}<small><span data-separately="${k}"></span> ${p.sep}</small>`, two(k, '2y', 2, 1), two(k, '3y', 3, 1)]), 'money wide')}<p class="small" id="fx-note" hidden></p></section>
<section class="wrap tsec"><h2>${p.gkH}</h2><dl class="dl">${p.gk.map((x) => { const [a, b] = x.split('|'); return `<div><dt>${a}</dt><dd>${b}</dd></div>`; }).join('')}</dl></section>`; },

  faq({ T }) { return head(T.faq.h1, '').replace('<p class="lead"></p>', '') + `<section class="wrap faq">${T.faq.qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`; },
  contact({ T, keep }) { const c = T.contact; return head(c.h1, c.p, '<p><a class="btn quiet" href="mailto:info@apexslotcarsystems.co.za">info@apexslotcarsystems.co.za</a></p>') + `<section class="wrap tsec"><h2>${c.k}</h2><p>${c.kp}</p><p>${keep()}</p><p class="small">${T.home.note}</p></section>`; },
};
function addonPage({ T, link, shot, keep }, a) { const t = T.addon, [n, one, who, what] = t.a[a], home = S.HOME_ADDONS.includes(a), k = S.priceKey(a);
  return `<section class="wrap head"><p class="tag">${home ? `${t.home} · ${t.inClub}` : t.club}</p><h1>${n}</h1><p class="lead">${one}</p></section>
<section class="wrap split top0"><div class="words"><h2>${t.does}</h2>${list(what)}<h2>${t.who}</h2><p>${who}</p><p class="price"><span data-price="${k}" data-mode="per_year"></span></p><p class="cta">${keep()}<a class="btn quiet" href="${link('pricing.html')}">${t.back}</a></p></div><div class="pics">${S.ADDON_SHOTS[a].map((x) => shot(x)).join('')}</div></section>`; }

// ---- write
/** A number stays with its unit, and French punctuation with its word. */
const tidy = (s) => s.replace(/(\d) (?=(?:ms|s|%|°C|°F|000)(?![a-z\d]))/g, '$1\u00a0').replace(/× (?=\d)/g, '×\u00a0').replace(/ (?=[?!:;](?:[\s<]|$))/g, '\u00a0');
const urls = [];
for (const l of LANGS) for (const [n, a] of [...S.PAGES.map((p) => [p]), ...[...S.HOME_ADDONS, ...S.CLUB_ADDONS].map((x) => ['', x])]) {
  const [file, html] = page(TEXT[l], n, a), out = path.join(__dirname, l === 'en' ? '' : l, file);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, tidy(html));
  urls.push([l, file]);
}
const at = (l, f) => `${SITE}/${l === 'en' ? '' : l + '/'}${f === 'index.html' ? '' : f}`;
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map(([l, f]) => `<url><loc>${at(l, f)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${at(x, f)}"/>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(__dirname, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${urls.length} pages in ${LANGS.length} languages`);
if (missing.size) console.log('No picture for: ' + [...missing].join(', '));
