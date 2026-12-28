'use strict';
/**
 * Asks APEX itself what each package brings: the templates, screen designs, overlays and blocks it ships, by the
 * names the app shows in each language. Run it again when APEX ships more of them.
 *
 *   node tools/names.js <folder of the APEX repository, npm ci done>
 *
 * It writes src/ships.json: { <language>: { <package>: { <list>: [names] } } }. A package lists what it adds to
 * what Home or Club has without it.
 */
const fs = require('fs'), path = require('path');
const { EventEmitter } = require('events');
const ROOT = path.resolve(process.argv[2] || '.');
const lib = (n) => require(path.join(ROOT, 'server', n));
const S = require('../src/structure');
const express = require(path.join(ROOT, 'node_modules/express'));
const editions = lib('editions'), i18n = lib('i18n');
const CODES = { en: 'en', es: 'es-ES', it: 'it-IT', fr: 'fr-FR', de: 'de-DE', nl: 'nl-NL' };
const HOME = ['championship', 'endurance', 'stream_overlay'];
const CLUB = ['championship_plus', 'endurance_plus', 'sector_timing', 'event_manager', 'event_manager_plus', 'screen_studio', 'broadcast_studio'];

const rights = (edition, addons) => ({
  ...editions.rights({ edition, key: edition === 'home' && !addons.length ? null : { edition, addons: addons.map((name) => ({ name, expires: '2099-12-31' })) } }),
  state: 'licensed', canRace: true, watermark: null,
});

async function open(edition, addons) {
  const db = lib('db').open(':memory:');
  lib('auth').setupAdmin(db, { club_name: 'Club', first_name: 'Ann', surname: 'Admin', nickname: 'Ann', username: 'ann', password: 'secret' });
  const hw = Object.assign(new EventEmitter(), { status: { connected: true, simulated: true }, durationMs: (us) => us / 1000 });
  for (const f of ['configure', 'relay', 'relaysAll', 'light', 'lightsOff', 'reset', 'setClockScale']) hw[f] = () => {};
  const { RaceEngine } = lib('engine/engine');
  const engine = new RaceEngine(db, hw);
  const status = rights(edition, addons);
  const app = express();
  app.use(express.json());
  app.use('/api', lib('api').createApi({ db, engine, hw, port: 8080, licence: { status: () => status, applyRevoked: () => false, enter() {} } }));
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const json = { 'content-type': 'application/json' };
  const login = await fetch(`${base}/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ username: 'ann', password: 'secret' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const call = async (url, method = 'GET', body) => {
    const r = await fetch(base + url, { method, headers: { ...json, cookie }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  return { call, edition, close: () => { engine.destroy(); server.close(); } };
}

const LOOKS = ['classicTower', 'laneStrip', 'resultsBoardHeatResult', 'heatResultStrip', 'resultsBoardOverall', 'bigPodium', 'classicTowerStandings', 'laneStripCupPosition', 'resultsBoardStandingsAsIt', 'heatResultStripStandings', 'roundResultStandings', 'podiumStandings', 'teamTower', 'teamLaneStrip', 'laneChangeBoard', 'laneChangeStrip', 'resultsBoardTeams', 'teamPodium'];
const uniq = (a) => [...new Set(a)];
/** APEX's own names of a table's rows, in the language asked. */
const named = (list) => list.filter((x) => x.origin === 'apex' || x.built_in || x.builtIn).map((x) => [x.name]);
async function ask(edition, addons, code) {
  const { call, close } = await open(edition, addons);
  await call('/preferences', 'PUT', { language: code });
  const cat = (await call('/template-catalogue')).items.filter((x) => x.source === 'apex' && !x.locked && !x.unavailable);
  const lay = await call('/screen-layouts');
  const own = lay.layouts.filter((x) => x.builtIn);
  const parts = Object.values(lay.widgets).filter((x) => x.roles.some((r) => r !== 'overlay'));
  const out = {
    templates: cat.map((x) => [x.name, x.type, x.description || '']),
    screens: own.filter((x) => x.role !== 'overlay').map((x) => [x.name]),
    overlays: own.filter((x) => x.role === 'overlay').map((x) => [x.name]),
    widgets: parts.map((x) => [x.label, x.fn]),
    bar: (await call('/race-screen/top-bar')).catalogue.map((x) => [x.key]),
    between: (await call('/race-screen-setups')).setups.filter((x) => x.origin === 'apex' && !x.unavailable).map((x) => [x.name]),
    rotations: named(await call('/rotations')),
    scoring: (await call('/scoring-schemes')).schemes.map((x) => [x.name]),
  };
  if (edition === 'club') Object.assign(out, { marshalling: named(await call('/marshalling')), penalties: named(await call('/penalties')) });
  close();
  // a shipped name as APEX words it in this language, also where a list still gives the English one
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, uniq(v.map(([n, ...more]) => JSON.stringify([i18n.shipped(n, code), ...more])))]));
}

(async () => {
  const all = {}, plain = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map((x) => JSON.parse(x))]).filter(([, v]) => v.length));
  const less = (o, ...bases) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.filter((x) => !bases.some((b) => b[k].includes(x)))]));
  const broadcast = lib('broadcast/overlay').catalogue({ endurance: true, classes: true, branding: true });
  const presets = Object.values(lib('broadcast/director-presets.json')).filter((x) => x.label);
  for (const [lang, code] of Object.entries(CODES)) {
    const res = (all[lang] = {}), word = (s) => i18n.word(s, code), key = (k) => i18n.t(code, k);
    const home = await ask('home', [], code), club = await ask('club', [], code), studio = await ask('club', ['screen_studio'], code);
    res.home = plain({ ...home, scoring: [], rotations: [] });
    res.club = plain(club);
    for (const a of HOME) res[a.replace(/_/g, '-')] = plain(less(await ask('home', [a], code), home));
    for (const a of CLUB) res[a.replace(/_/g, '-')] = plain(less(await ask('club', [a], code), club));
    // Which more pages an event add-on brings to Screen Studio
    for (const a of ['event_manager', 'event_manager_plus']) res[a.replace(/_/g, '-')].studio = plain(less(await ask('club', [a, 'screen_studio'], code), club, studio)).screens;
    res.championship.scoring = plain(home).scoring;
    const { widgets } = res.club;
    for (const o of Object.values(res)) delete o.widgets;
    res['screen-studio'].widgets = widgets;
    res.home.screens = [[key('screenlist.lookLiveBoard')], [key('screenlist.lookTowerAndClock')]];
    res.names = Object.fromEntries(Object.values(S.LAYOUT_SHOTS).map((n) => [n, i18n.shipped(n, code)]));
    res['screen-studio'].lane = ['ClubRace', 'Championship', 'Endurance'].map((x) => [key(`lane.look${x}`), '', key(`lane.look${x}Help`)]);
    Object.assign(res['broadcast-studio'], { graphics: broadcast.widgets.map((x) => [word(x.label), x.fn]), zones: broadcast.zones.map((x) => [word(x.label)]), scenes: broadcast.scenes.map((x) => [word(x.label)]), director: presets.map((x) => [key(`srvBroadcastDirector.preset${x.label}`), '', key(`srvBroadcastDirector.preset${x.label}Help`)]) });
    res['stream-overlay'].looks = LOOKS.map((k) => [key(`overlayLooks.${k}`)]);
    for (const e of ['home', 'club']) res[e].bar = res[e].bar.map(([k]) => [key(`topbar.w${k.replace(/(^|_)(.)/g, (_, a, b) => b.toUpperCase())}`)]);
    // The words the app itself uses for the kinds of template and of part
    res.words = { race: key('tplcat.typeRace'), qualifying: key('tplcat.typeQualifying'), endurance: key('tplcat.typeEndurance'), stages: key('tplcat.typeStages'), live: key('gallery.liveData'), stats: key('gallery.statistics'), story: key('gallery.story'), records: key('gallery.records') };
  }
  fs.writeFileSync(path.join(__dirname, '../src/ships.json'), `{\n${Object.entries(all).map(([l, o]) => `${JSON.stringify(l)}: {\n${Object.entries(o).map(([p, x]) => `${JSON.stringify(p)}: ${JSON.stringify(x)}`).join(',\n')}\n}`).join(',\n')}\n}\n`);
  for (const [p, o] of Object.entries(all.en)) console.log(p, Object.entries(o).map(([k, v]) => `${k} ${v.length}`).join(', '));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
