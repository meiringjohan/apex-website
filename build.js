#!/usr/bin/env node
'use strict';
// Builds the website: node build.js. Words are in src/text/<language>.js, the rest in src/ (README.md).
// The pages it writes are committed, because GitHub Pages serves the repository as it is.
const fs = require('fs'), path = require('path');
const S = require('./src/structure'), D = require('./src/diagrams'), SHIPS = require('./src/ships.json');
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

// ---- what APEX ships (src/ships.json, made by tools/names.js)
/** What a picture shows: a screen APEX ships has APEX's own name, a made-up club its name, the rest is in the texts. */
function caption(T, n) {
  const ships = SHIPS[T.lang], club = S.BRANDS.find((b) => n.startsWith(b.id + '-'));
  if (club) return `${club.name}: ${T.club.brandShots[n.slice(club.id.length + 1)]}`;
  if (S.LAYOUT_SHOTS[n]) return ships.names[S.LAYOUT_SHOTS[n]];
  if (S.OVERLAY_SHOTS[n]) return ships['broadcast-studio'].overlays[SHIPS.en['broadcast-studio'].overlays.findIndex(([x]) => x === S.OVERLAY_SHOTS[n][0])][0];
  if (S.LOOK_SHOTS[n]) return ships['stream-overlay'].looks[S.LOOK_SHOTS[n][3]][0];
  if (S.LANE_SHOTS[n]) return ships['screen-studio'].lane[Object.keys(S.LANE_SHOTS).indexOf(n)][0];
  return T.shots[n];
}
/** The packages a ready-made page comes with. */
const comesWith = (n) => { const name = S.LAYOUT_SHOTS[n], has = (p, k) => (SHIPS.en[p][k] || []).some(([x]) => x === name);
  if (has('club', 'screens')) return ['club']; return has('screen-studio', 'screens') ? ['screen-studio'] : ['screen-studio', 'event-manager']; };
const LISTS = ['templates', 'rotations', 'marshalling', 'penalties', 'scoring', 'screens', 'between', 'bar', 'studio', 'overlays', 'looks', 'graphics', 'zones', 'scenes', 'director', 'lane', 'widgets'];
const chips = (xs) => `<ul class="chips">${xs.map(([n]) => `<li>${n}</li>`).join('')}</ul>`;
/** One of a package's lists: names, with what each is for where APEX says so. */
function names(T, pkg, k) {
  const words = SHIPS[T.lang].words, all = SHIPS[T.lang][pkg][k];
  const told = (xs) => (xs.some((x) => x[2]) ? `<dl class="told">${xs.map(([n, , d]) => `<div><dt>${n}</dt>${d ? `<dd>${d}</dd>` : ''}</div>`).join('')}</dl>` : chips(xs));
  if (k === 'scoring') return `<p>${T.ships.scoringP}</p>`; // APEX has these names in English only
  const kinds = [...new Set(all.map((x) => x[1]))];
  return kinds.length < 2 || k === 'graphics' ? told(all) : kinds.map((t) => { const xs = all.filter((x) => x[1] === t); return `<h4>${words[t]} <b>${xs.length}</b></h4>${told(xs)}`; }).join('');
}
const listsOf = (pkg) => LISTS.filter((k) => SHIPS.en[pkg] && SHIPS.en[pkg][k]);
const ship = (T, pkg, k, open) => `<details class="ship"${open ? ' open' : ''}><summary>${T.ships.lists[k]} <b>${SHIPS.en[pkg][k].length}</b></summary>${names(T, pkg, k)}</details>`;
/** "Race templates 9, Race screen pages 5 …" on a package's tile. */
const counts = (T, pkg) => (listsOf(pkg).length ? `<ul class="counts">${listsOf(pkg).map((k) => `<li>${T.ships.lists[k]} <b>${SHIPS.en[pkg][k].length}</b></li>`).join('')}</ul>` : '');
const gallery = (shot, xs, cap) => `<div class="gal">${xs.map((n) => shot(n, '', cap ? cap(n) : true)).join('')}</div>`;

function page(T, name, addon) {
  const l = T.lang, ui = T.ui, deep = !!addon, up = (deep ? '../' : '') + (l === 'en' ? '' : '../'), here = deep ? '../' : '';
  const file = addon ? `add-ons/${addon}.html` : `${name}.html`;
  const link = (p) => here + p;
  const url = (lang) => `${SITE}/${lang === 'en' ? '' : lang + '/'}${file === 'index.html' ? '' : file}`;
  const toLang = (lang) => up + (lang === 'en' ? '' : lang + '/') + file;

  /** A picture of the app: the light and the dark one, whichever the page is showing. */
  const shot = (n, cls = '', cap = true, eager = false) => {
    const kind = n.startsWith('phone-') ? 'phone' : n.startsWith('tablet-') ? 'tablet' : /-report$/.test(n) ? 'page' : /^(race-screen|screen-2|lane-screen|overlay|overlay-studio|screen-signin|track-call|left-column|enduro-plus-screen|sectors-screen|sectors-board|[plo]-.+|lane-.+|.+-(wait|race|stream))$/.test(n) ? 'tv' : 'desk';
    const [w, h] = kind === 'phone' ? [390, 780] : kind === 'tablet' ? [1024, 768] : kind === 'tv' ? [1280, 720] : kind === 'page' ? [794, 560] : [1280, 800], alt = caption(T, n);
    const src = (t) => [l, 'en'].map((x) => `shots/${x}/${n}-${t}.webp`).find((f) => fs.existsSync(path.join(__dirname, f)));
    const d = src('dark'), g = src('light') || d;
    if (!d) { missing.add(`${l}: ${n}`); return ''; }
    const img = (f, c) => `<img${c ? ` class="${c}"` : ''} src="${up}${f}" alt="${plain(alt)}" width="${w}" height="${h}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
    return `<figure class="shot ${kind} ${cls}"><button type="button" data-lightbox aria-label="${plain(ui.enlarge)}: ${plain(alt)}">${d === g ? img(d, '') : img(d, 'on-dark') + img(g, 'on-light')}</button>${cap ? `<figcaption>${cap === true ? alt : cap}</figcaption>` : ''}</figure>`;
  };
  const A = T.addon.a, addName = (a) => A[a][0];
  const cx = { T, ui, l, link, up, shot, addName, keep: (c = 'btn') => `<a class="${c}" href="${MAIL(T)}">${ui.keep}</a>` };
  const body = addon ? addonPage(cx, addon) : VIEWS[name](cx);
  const title = addon ? `${addName(addon)} · APEX Race Control` : T[name === 'index' ? 'home' : name].title;
  const desc = addon ? A[addon][1] : T[name === 'index' ? 'home' : name].desc;
  const nav = [['features', ui.features], ['club', 'Club'], ['timing', ui.timing], ['screens', ui.screens], ['phone', ui.phone], ['hardware', ui.hardware], ['packages', ui.packages]];
  const a = (p, t) => `<a href="${link(p + '.html')}"${p === name && !addon ? ' aria-current="page"' : ''}>${t}</a>`;
  const adds = (xs) => xs.map((x) => `<a href="${link(`add-ons/${x}.html`)}"${x === addon ? ' aria-current="page"' : ''}>${addName(x)}</a>`).join('');
  const langs = LANGS.map((x) => `<a href="${toLang(x)}" hreflang="${x}" lang="${x}" data-lang="${x}"${x === l ? ' aria-current="true"' : ''}>${TEXT[x].name}</a>`).join('');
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
<script src="${up}site.js" defer></script>
</head>
<body data-close="${plain(ui.close)}">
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
/** One tile for each add-on: which edition it is for and all it does. */
const addTiles = (T, link, xs, all) => xs.map((a) => { const [n, one, , what] = T.addon.a[a]; return `<article><p class="tag">${S.HOME_ADDONS.includes(a) ? `${T.addon.home} · ${T.addon.inClub}` : T.addon.club}</p><h3><a href="${link(`add-ons/${a}.html`)}">${n}</a></h3><p>${one}</p>${list(what)}${all && counts(T, a) ? `<p class="small">${T.ships.comes}</p>${counts(T, a)}<p><a class="go" href="${link(`add-ons/${a}.html`)}#comes">${T.ships.more}</a></p>` : ''}</article>`; }).join('');
/** The phone as a lap counter (real pictures of the app) and at a sector point (a drawing, and its caption says so). */
const byPhone = (T, shot, link) => { const h = T.hardware; return `<section class="wrap band"><div class="words"><h2>${h.camH}</h2><p>${h.camP}</p></div><div class="eds"><article><h3>${h.camHomeH}</h3>${list(h.camHome)}<div class="phones two">${shot('phone-cam-setup')}${shot('phone-cam-timing')}</div></article><article><h3>${h.camClubH}</h3>${list(h.camClub)}<div class="phones two">${shot('phone-cam-split')}</div><p><a class="go" href="${link('add-ons/sector-timing.html')}">${T.addon.a['sector-timing'][0]}</a></p></article></div></section>`; };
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
<section class="wrap band"><h2>${h.eH}</h2><div class="eds"><article><h3>Home</h3><p>${h.eHome}</p></article><article><h3>Club</h3><p>${h.eClub}</p></article></div>${go('packages.html', T.addon.back)}</section>
<section class="wrap band langs"><h2>${h.lH}</h2><p>${h.lP}</p><p class="lang-row">${LANGS.map((x) => `<span lang="${x}">${TEXT[x].name}</span>`).join('')}</p></section>`; },

  features({ T, ui, link, shot, addName }) { const f = T.features;
    const tag = (t) => { const add = (a) => `<a href="${link(`add-ons/${a}.html`)}">${addName(a)}</a>`;
      if (t === 'b') return ['home club', f.both]; if (t === 'c') return ['club', f.club];  if (t.startsWith('h:')) return ['club add', f.withHome.replace('{0}', add(t.slice(2)))]; return ['add', t.split(',').map(add).join(', ')]; };
    return head(f.h1, f.lead) + `<div class="wrap filter" role="group" aria-label="${ui.features}">${[['all', f.filterAll], ['home', f.filterHome], ['club', f.filterClub], ['add', f.filterAdd]].map(([k, t], i) => `<button type="button" data-filter="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
<nav class="wrap jump" aria-label="${ui.features}">${S.SECTIONS.map((s, i) => `<a href="#${s.id}">${f.secs[i].h}</a>`).join('')}<a href="#addons">${ui.addons}</a></nav>
${S.SECTIONS.map((s, i) => { const tags = s.tags.split(' '); return `<section class="wrap fsec" id="${s.id}"><div class="fh"><h2>${f.secs[i].h}</h2>${s.shot ? shot(s.shot) : ''}</div><div class="flist">${f.secs[i].items.map((x, k) => { const [n, d] = x.split('|'), [c, w] = tag(tags[k]); return `<article data-in="${c}"><h3>${n}</h3><p>${d}</p><p class="tag">${w}</p></article>`; }).join('')}</div></section>`; }).join('\n')}
<section class="wrap tsec" id="addons"><h2>${ui.addons}</h2><h3>${ui.forHome}</h3><div class="packs">${addTiles(T, link, S.HOME_ADDONS)}</div><h3>${ui.forClub}</h3><div class="packs">${addTiles(T, link, S.CLUB_ADDONS)}</div></section>`; },

  timing({ T, link }) { const t = T.timing, sec = (h, p, b, n = '') => `<section class="wrap tsec"><h2>${h}</h2>${p ? `<p>${p}</p>` : ''}${b}${n ? `<p class="small">${n}</p>` : ''}</section>`; void link;
    return head(t.h1, t.lead) + sec(t.clockH, t.clockP, D.clocks(T), t.clockNote)
+ `<section class="wrap tsec"><h2>${t.tryH}</h2><p>${t.tryP}</p><div class="try" data-try data-fast="${t.tryFast}" data-slow="${t.trySlow}"><div class="try-in"><label>${t.tryErr}<output data-o="err"></output><input type="range" min="-50" max="50" value="30" data-i="err"></label><label>${t.tryLap}<output data-o="lap"></output><input type="range" min="30" max="150" value="60" data-i="lap"></label></div><div class="board"><div class="raw"><span>${t.trySays}</span><b data-o="raw">6.018</b></div><div class="ok"><span>${t.tryApex}</span><b data-o="ok">6.000</b></div></div><p>${t.tryHeat} <b data-o="heat"></b></p></div></section>`
+ sec(t.msgH, t.msgP, D.messages(T)) + sec(t.chH, '', D.charts(T) + list(t.chL), t.chNote) + sec(t.exH, t.exP, table(t.exCols, t.exRows, 'sums wide')) + sec(t.smH, t.smP, D.same(T))
+ `<section class="wrap grid2 tsec"><div><h2>${t.acH}</h2><p>${t.acP}</p>${table(t.acCols, t.acRows)}</div><div><h2>${t.teH}</h2><p>${t.teP}</p>${table(t.teCols, t.teRows)}<p class="small">${t.teNote}</p></div></section>`
+ sec(t.rkH, t.rkP, table(t.rkCols, t.rkRows, 'wide'), t.rkNote) + `<section class="wrap grid2 tsec"><div><h2>${t.plH}</h2><p>${t.plP}</p>${list(t.plL)}</div><div><h2>${t.enH}</h2>${list(t.enL)}</div></section>`; },

  screens({ T, link, shot }) { const s = T.screens;
    return head(s.h1, s.lead) + split(`<h2>${s.rH}</h2><p>${s.rP}</p>${list(s.rL)}`, shot('race-screen') + shot('left-column'))
+ `<section class="wrap band"><div class="words"><h2>${s.oH}</h2><p>${s.oP}</p></div><div class="cards3">${['live-screen', 'screens-list', 'between-cards'].map((n) => shot(n)).join('')}</div><p><a class="go" href="${link('club.html')}">${T.club.h1}</a></p></section>
<section class="wrap band"><div class="words"><h2>${s.gH}</h2><p>${s.gP}</p></div>${gallery(shot, Object.keys(S.LAYOUT_SHOTS), (n) => `${caption(T, n)}<br>${comesWith(n).map((p) => (p === 'club' ? 'Club' : T.addon.a[p][0])).join(' + ')}`)}</section>`
+ `<section class="wrap band"><div class="words"><h2>${s.mH}</h2><p>${s.mP}</p></div><div class="cards3">${['screen-builder', 'screen-2', 'lane-screen'].map((n, i) => shot(n, '', s.mCaps[i])).join('')}</div><p><a class="go" href="${link('add-ons/screen-studio.html')}">Screen Studio</a></p></section>
<section class="wrap band"><div class="words"><h2>${s.pH}</h2><p>${s.pP}</p></div>${names(T, 'screen-studio', 'widgets')}</section>
<section class="wrap band"><div class="words"><h2>${s.lH}</h2><p>${s.lP}</p></div>${gallery(shot, Object.keys(S.LANE_SHOTS))}</section>`
+ split(`<h2>${s.bH}</h2><p>${s.bP}</p>${list(s.bL)}<p><a class="go" href="${link('add-ons/broadcast-studio.html')}">Broadcast Studio</a></p>`, shot('overlay-studio', '', s.bCaps[0]) + shot('overlay-builder', '', s.bCaps[1]), 'flip')
+ `<section class="wrap band">${gallery(shot, Object.keys(S.OVERLAY_SHOTS))}${['overlays', 'graphics', 'zones', 'scenes', 'director'].map((k) => ship(T, 'broadcast-studio', k)).join('')}</section>`
+ split(`<h2>${s.sH}</h2><p>${s.sP}</p><p><a class="go" href="${link('add-ons/stream-overlay.html')}">Stream Overlay</a></p>`, shot('overlay')) + `<section class="wrap band"><div class="words"><h2>${s.kH}</h2><p>${s.kP}</p></div>${gallery(shot, Object.keys(S.LOOK_SHOTS))}</section>`; },

  phone({ T, shot, link, addName }) { const p = T.phone, B = Object.fromEntries(p.blocks.map((x) => [x[0], x]));
    const name = (g) => p.groups[g] || `<a href="${link(`add-ons/${g}.html`)}">${addName(g)}</a>`;
    return head(p.h1, p.lead) + byPhone(T, shot, link)
+ S.PHONE_GROUPS.map(([g, ks]) => `<section class="wrap pgroup" id="${g}"><h2>${name(g)}</h2><div class="pgrid">${ks.map((k) => { const [, h, d, l] = B[k]; return `<article>${shot(S.PHONE_SHOTS[k], '', false)}<div><h3>${h}</h3><p>${d}</p>${list(l)}</div></article>`; }).join('')}</div></section>`).join('')
+ `<section class="wrap band" id="tablet"><div class="words"><h2>${p.tH}</h2><p>${p.tP}</p></div><div class="tabs">${Object.entries(S.TABLET_SHOTS).map(([k, n]) => `<article>${shot(n, '', false)}<h3>${p.tabs[k][0]}</h3><p>${p.tabs[k][1]}</p></article>`).join('')}</div>${list(p.tL)}</section>`
+ split(`<h2>${p.qH}</h2><p>${p.qP}</p>`, shot('qr-codes')); },

  hardware({ T, shot, link }) { const h = T.hardware;
    return head(h.h1, h.lead) + `<section class="wrap tsec"><h2>${h.lcH}</h2>${table(h.lcCols, h.lcRows, 'wide')}</section>` + split(`<h2>${h.megaH}</h2><p>${h.megaP}</p>${list(h.mega)}<p>${h.megaS.replace('{0}', link('add-ons/sector-timing.html'))}</p>`, shot('track-rows') + shot('row-test')) + byPhone(T, shot, link) + split(`<h2>${h.trH}</h2>${list(h.trL)}`, shot('hardware'))
+ `<section class="wrap band"><div class="words"><h2>${h.seH}</h2><p>${h.seP}</p></div><div class="cards2">${['hw-pins', 'hw-trackmate', 'hw-rc', 'network'].map((n, i) => { const [t, x] = h.seCards[i].split('|'); return `<article>${shot(n, '', false)}<h3>${t}</h3><p>${x}</p></article>`; }).join('')}</div></section>`
+ `<section class="wrap tsec"><h2>${h.coH}</h2>${table(h.coCols, h.coRows)}<p class="small">${h.coNote}</p></section><section class="wrap split hs"><div class="words"><h2>${h.wiH}</h2><p>${h.wiP}</p></div>${D.hotspot(T)}</section>`; },

  packages({ T, ui, link, keep }) { const p = T.packages;
    return head(p.h1, p.lead, `<p class="banner">${p.banner}</p>`)
+ `<section class="wrap eds"><article><h2>Home</h2><p class="price">${ui.free}</p><p>${p.home}</p>${list(p.homeL)}<p class="small">${T.ships.comes}</p>${counts(T, 'home')}<p class="small">${T.ships.quick}</p>${keep()}</article><article><h2>Club</h2><p class="price">${p.trial}</p><p>${p.club}</p>${list(p.clubL)}<p class="small">${T.ships.comes}</p>${counts(T, 'club')}<p><a class="go" href="${link('club.html')}">${T.club.h1}</a></p>${keep()}</article></section>
<section class="wrap tsec"><h2>${p.addH}</h2><p>${p.addP}</p><div class="packs">${addTiles(T, link, S.CLUB_ADDONS, true)}${addTiles(T, link, S.HOME_ADDONS, true)}</div></section>
<section class="wrap tsec"><h2>${T.ships.homeH}</h2>${ship(T, 'home', 'templates', true)}<p>${T.ships.quick}</p>${['screens', 'bar', 'between'].map((k) => ship(T, 'home', k, true)).join('')}</section>`; },

  club({ T, link, shot, keep, addName }) { const c = T.club, band = (h, p, b) => `<section class="wrap band"><div class="words"><h2>${h}</h2><p>${p}</p></div>${b}</section>`;
    return head(c.h1, c.lead, `<p class="cta">${keep()}<a class="btn quiet" href="${link('packages.html')}">${T.addon.back}</a></p>`)
+ split(`<h2>${c.rH}</h2><p>${c.rP}</p>${list(c.rL)}`, shot('race-screen') + shot('left-column'))
+ band(c.sH, c.sP, gallery(shot, [...Object.keys(S.LAYOUT_SHOTS).filter((n) => comesWith(n)[0] === 'club'), 'live-screen', 'between-cards']) + ['bar', 'screens', 'between'].map((k) => ship(T, 'club', k)).join(''))
+ band(c.tH, c.tP, `<div class="cards2">${shot('races')}${shot('make-mine')}</div>${names(T, 'club', 'templates')}`)
+ band(c.bH, c.bP, `<div class="cards3">${['rotations', 'marshal-builder', 'scoring'].map((n) => shot(n)).join('')}</div>${['rotations', 'marshalling', 'penalties', 'scoring'].map((k) => ship(T, 'club', k, true)).join('')}`)
+ split(`<h2>${c.nH}</h2>${list(T.packages.clubL)}`, shot('calendar') + shot('phone-myraces', 'over'), 'flip')
+ split(`<h2>${c.brH}</h2><p>${c.brP}</p>${list(c.brL)}`, shot('branding'))
+ band(c.exH, c.exP, S.BRANDS.map((b) => `<article class="brandex"><h3><img src="${T.lang === 'en' ? '' : '../'}img/clubs/${b.id}.svg" alt="" width="52" height="52"> ${b.name} <span class="tag">${c.exTag}</span></h3><div class="gal">${['wait', 'race', 'stream', 'report'].map((k) => shot(`${b.id}-${k}`, '', c.brandShots[k])).join('')}</div></article>`).join(''))
+ `<section class="wrap band"><div class="words"><h2>${c.aH}</h2><p>${c.aP}</p></div><dl class="told">${S.CLUB_ADDONS.map((a) => `<div><dt><a href="${link(`add-ons/${a}.html`)}">${addName(a)}</a></dt><dd>${T.addon.a[a][1]}</dd></div>`).join('')}</dl></section>`; },

  faq({ T }) { return head(T.faq.h1, '').replace('<p class="lead"></p>', '') + `<section class="wrap faq">${T.faq.qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`; },
  contact({ T, keep }) { const c = T.contact; return head(c.h1, c.p, '<p><a class="btn quiet" href="mailto:info@apexslotcarsystems.co.za">info@apexslotcarsystems.co.za</a></p>') + `<section class="wrap tsec"><h2>${c.k}</h2><p>${c.kp}</p><p>${keep()}</p><p class="small">${T.home.note}</p></section>`; },
};
function addonPage({ T, link, shot, keep }, a) { const t = T.addon, [n, one, who, what] = t.a[a], home = S.HOME_ADDONS.includes(a);
  return `<section class="wrap head"><p class="tag">${home ? `${t.home} · ${t.inClub}` : t.club}</p><h1>${n}</h1><p class="lead">${one}</p></section>
<section class="wrap split top0"><div class="words"><h2>${t.does}</h2>${list(what)}<h2>${t.who}</h2><p>${who}</p><p class="cta">${keep()}<a class="btn quiet" href="${link('packages.html')}">${t.back}</a></p></div><div class="pics">${S.ADDON_SHOTS[a].map((x) => shot(x)).join('')}</div></section>${(t.more[a] || []).map(([h, p, l], i) => { const xs = S.ADDON_MORE[a][i], words = `<h2>${h}</h2><p>${p}</p>${l.length ? list(l) : ''}`, phones = xs.every((n) => n.startsWith('phone-'));
    if (phones && xs.length > 1) return `<section class="wrap band"><div class="words">${words}</div><div class="phones">${xs.map((n) => shot(n)).join('')}</div></section>`;
    return split(words, xs.map((n, k) => shot(n, k && n.startsWith('phone-') ? 'over' : '')).join(''), i % 2 ? '' : 'flip'); }).join('')}${S.ADDON_GALLERY[a] ? `<section class="wrap band">${gallery(shot, S.ADDON_GALLERY[a])}</section>` : ''}${listsOf(a).length ? `<section class="wrap tsec" id="comes"><h2>${T.ships.comes}</h2>${listsOf(a).map((k) => ship(T, a, k, SHIPS.en[a][k].length <= 40)).join('')}</section>` : ''}`; }

// ---- write
/** A number stays with its unit, and French punctuation with its word. */
const tidy = (s) => s.replace(/(\d) (?=(?:ms|s|%|°C|°F|000)(?![a-z\d]))/g, '$1\u00a0').replace(/× (?=\d)/g, '×\u00a0').replace(/ (?=[?!:;](?:[\s<]|$))/g, '\u00a0');
const urls = [];
for (const l of LANGS) for (const [n, a] of [...S.PAGES.map((p) => [p]), ...[...S.HOME_ADDONS, ...S.CLUB_ADDONS].map((x) => ['', x])]) {
  const [file, html] = page(TEXT[l], n, a), out = path.join(__dirname, l === 'en' ? '' : l, file);
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, tidy(html));
  urls.push([l, file]);
}
// the old address of the packages page, for links and search engines that still have it
for (const l of LANGS) fs.writeFileSync(path.join(__dirname, l === 'en' ? '' : l, 'pricing.html'), `<!doctype html>\n<html lang="${l}"><head><meta charset="utf-8"><title>${esc(TEXT[l].packages.title)}</title><link rel="canonical" href="${SITE}/${l === 'en' ? '' : l + '/'}packages.html"><meta http-equiv="refresh" content="0; url=packages.html"></head><body><p><a href="packages.html">${TEXT[l].ui.packages}</a></p></body></html>\n`);
const at = (l, f) => `${SITE}/${l === 'en' ? '' : l + '/'}${f === 'index.html' ? '' : f}`;
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map(([l, f]) => `<url><loc>${at(l, f)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${at(x, f)}"/>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(__dirname, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${urls.length} pages in ${LANGS.length} languages`);
if (missing.size) console.log('No picture for: ' + [...missing].join(', '));
