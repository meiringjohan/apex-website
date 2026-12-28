'use strict';
/**
 * Takes the website's pictures from the real app: a made-up club on the simulator, in one language,
 * light and dark. Run it again when APEX's screens change.
 *
 *   node tools/shots.js <folder of the APEX repository, npm ci done> <language> <out folder> [port] [only,these]
 *
 * It writes <out>/<language>/<name>-dark.png and -light.png; tools/shots-webp.py turns those into shots/.
 */
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const [, , ROOT, LANG, OUTDIR, PORT = '8101', ONLY = ''] = process.argv;
const OUT = path.join(OUTDIR, LANG), BASE = `http://127.0.0.1:${PORT}`;
const only = ONLY ? ONLY.split(',') : null;
const want = (...n) => !only || n.some((x) => only.includes(x));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CODES = { en: 'en', es: 'es-ES', it: 'it-IT', fr: 'fr-FR', de: 'de-DE', nl: 'nl-NL' };
const lib = (n) => require(path.join(ROOT, 'server', n));

function database(dir) {
  const db = lib('db');
  const real = db.open(path.join(dir, 'real.db'));
  lib('auth').setupAdmin(real, { club_name: 'Riverside Slot Club', first_name: 'Alex', surname: 'Smith', nickname: 'Alex', username: 'alex', password: 'test1' });
  db.setSetting(real, 'simulator', '1');
  const track = real.prepare('SELECT id FROM tracks ORDER BY id LIMIT 1').get().id;
  real.prepare('UPDATE tracks SET num_lanes = 4 WHERE id = ?').run(track);
  for (let i = 0; i < 4; i++) {
    if (!real.prepare('SELECT 1 FROM track_lanes WHERE track_id = ? AND lane_number = ?').get(track, i + 1)) {
      real.prepare('INSERT INTO track_lanes (track_id, lane_number, name, color) VALUES (?,?,?,?)').run(track, i + 1, db.LANE_NAMES[i], db.LANE_COLORS[i]);
    }
  }
  const file = path.join(dir, 'apex.db');
  lib('demo').buildDemo({ file, realDb: real });
  real.close();
  const d = db.open(file);
  // Race Control and the race screen are photographed apart, so One screen is off.
  db.setSetting(d, 'one_screen', '0');
  db.setSetting(d, 'one_screen_start', '1');
  d.close();
  return file;
}

/** A plain drawing of a track, behind the see-through stream overlay (where a stream shows its camera). */
const TRACK = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" preserveAspectRatio="none"><rect width="1280" height="720" fill="#3b4a35"/><path d="M-60 640C300 560 420 180 760 170S1200 300 1360 250" fill="none" stroke="#c9ced3" stroke-width="300"/><path d="M-60 640C300 560 420 180 760 170S1200 300 1360 250" fill="none" stroke="#24292f" stroke-width="284"/>${[-96, -32, 32, 96].map((o, i) => `<path transform="translate(${o * 0.35} ${o})" d="M-60 640C300 560 420 180 760 170S1200 300 1360 250" fill="none" stroke="${['#e53935', '#1e88e5', '#43a047', '#fdd835'][i]}" stroke-width="5" opacity=".9"/>`).join('')}</svg>`)}`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apex-web-'));
  const srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, APEX_SIMULATOR: '1', APEX_NTP: '0', PORT, APEX_DB: database(dir) } });
  process.on('exit', () => srv.kill());
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${BASE}/api/live`).then((r) => r.status < 500, () => false)) break;
    await sleep(300);
  }
  const browser = await chromium.launch();
  const made = {};
  const context = async (theme, kind) => {
    const k = theme + kind;
    if (made[k]) return made[k];
    const phone = kind === 'phone' || kind === 'guest';
    const c = await browser.newContext(phone
      ? { viewport: { width: 390, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, colorScheme: theme }
      : { viewport: { width: 1280, height: kind === 'tv' ? 720 : 800 }, deviceScaleFactor: 1, colorScheme: theme });
    await c.addInitScript((t) => {
      try { localStorage.setItem('apex.themeChoice', t); localStorage.setItem('apex.theme', t); } catch (e) { /* no storage */ }
      document.addEventListener('DOMContentLoaded', () => {
        const st = document.createElement('style');
        st.textContent = '.licence-bar.demo,.watermark,.watermark-tag,.tour,.tour-back,.sc-menu,.ov-rehearse,.edition-badge{display:none!important}';
        document.head.appendChild(st);
      });
    }, theme);
    await c.route('**/api/public/licence', (r) => r.fulfill({ json: {} }));
    if (kind !== 'guest') await c.request.post(`${BASE}/api/auth/login`, { data: { username: 'alex', password: 'test1' } });
    return (made[k] = c);
  };
  const admin = await context('dark', 'desk');
  const api = async (p, method = 'GET', data) => {
    const r = await admin.request.fetch(`${BASE}/api${p}`, { method, data });
    const j = await r.json().catch(() => null);
    if (!r.ok()) throw new Error(`${method} ${p}: ${(j && j.error) || r.status()}`);
    return j;
  };
  // APEX's own layouts by their English names, so before the language changes
  const layouts = await api('/screen-layouts').then((l) => (Array.isArray(l) ? l : l.layouts || []));
  const studio = (await api('/screen-layouts?kind=overlay').then((l) => (Array.isArray(l) ? l : l.layouts || []))).concat(layouts).find((x) => x.kind === 'overlay' && /Broadcast heats/i.test(x.name)) || {};
  await api('/preferences', 'PUT', { language: CODES[LANG] });
  if ((await api('/public/language')).install !== CODES[LANG]) throw new Error(`APEX did not change to ${LANG}`);

  const both = async (name, kind, fn, themes = ['dark', 'light']) => {
    if (!want(name)) return;
    await Promise.all(themes.map(async (theme) => {
      const page = await (await context(theme, kind)).newPage();
      page.setDefaultTimeout(8000);
      try {
        await fn(page, theme);
        // a race screen's own "Tap to enable sound" and "Full screen" buttons
        if (kind === 'tv') await page.addStyleTag({ content: 'body button{display:none!important}' });
        await page.screenshot({ path: path.join(OUT, `${name}-${theme}.png`) });
      } catch (e) {
        console.log('FAIL', LANG, name, theme, e.message.split('\n')[0]);
        await page.screenshot({ path: path.join(OUT, `_fail-${name}-${theme}.png`) }).catch(() => {});
      }
      await page.close();
    }));
  };
  const at = (route, wait = 1500, then) => async (page, theme) => {
    await page.goto(`${BASE}/#/${route}`);
    await page.waitForTimeout(wait);
    if (then) await then(page, theme);
  };
  const url = (u, wait = 1800) => async (page) => { await page.goto(BASE + u); await page.waitForTimeout(wait); };
  const camera = async (p) => { await p.addStyleTag({ content: `html,body{background:url("${TRACK}") center/cover!important}` }); await p.waitForTimeout(300); };
  const T = await api('/templates');
  const tpl = (k) => T.find((x) => x.example === k || x.name === k);
  const top = (sel) => (page) => page.locator(sel).first().evaluate((el) => { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -16); });

  // ---------------------------------------------------------------- pages
  await both('setup', 'desk', at('setup', 1500, top('.setup-tiles, .tiles, main h2')));
  await both('templates', 'desk', at('setup/templates'));
  await both('stages', 'desk', at(`setup/templates/${tpl('grand-prix').id}`, 1500, async (page) => {
    for (let i = 0; i < 2; i++) {
      await page.locator('main .btn.primary').last().click();
      await page.waitForTimeout(900);
    }
    await page.waitForTimeout(3500);
    await top('.stage-list')(page);
  }));
  await both('make-mine', 'desk', at('setup/templates', 1500, async (page) => {
    await page.locator('.tc-apex summary').first().click();
    await page.waitForTimeout(1200);
    // the first "Make mine" (a button that is not Edit, Copy or Delete) in APEX's own list
    await page.locator('.tc-apex .apex-shelf-rows .btn.primary').first().click();
    await page.waitForTimeout(1200);
  }));
  await both('import', 'desk', at('setup/import'));
  await both('share', 'desk', at('setup/backup'));
  await both('part-laps', 'desk', at('setup/part-laps', 2000));
  await both('hardware', 'desk', at('setup/hardware', 1800));
  const layout = (name) => layouts.find((x) => x.name === name) || {};
  await both('screen-builder', 'desk', at(`setup/race-screens/layout-${layout('Club race: Race centre').id}`, 5000));
  if (want('overlay-builder')) {
    const own = await api('/screen-layouts', 'POST', { from: studio.id, kind: 'overlay', name: 'Riverside live' });
    await both('overlay-builder', 'desk', at(`setup/overlays/layout-${own.id || own.layout?.id}`, 6000));
  }
  if (want('screen-2')) {
    await api('/race-screens', 'POST', { name: 'Pit wall' });
    await api('/race-screens/2/layout', 'PUT', { type: 'club_race', uid: layout('Club race: Race centre').uid });
  }
  await both('overlay-studio', 'tv', async (p) => { await url(`/overlay?preview=1&rehearse=1&layout=${studio.uid}&phase=racing`, 9000)(p); await camera(p); }, ['dark']);
  await both('championship', 'desk', at('results/championship/3', 1800));
  const events = await api('/events?from=2000-01-01&to=2030-01-01');
  await both('event', 'desk', at(`events/${events.filter((e) => /Grand Prix/.test(e.name)).pop().id}`, 1800));
  const races = await api('/races?status=finished');
  const night = races.find((x) => /Club night/.test(x.event_name || x.name));
  await both('results', 'desk', at(`results/race/${night.id}`, 1800, top('main .tabs')));
  await both('race-story', 'desk', at(`results/race/${night.id}`, 1800, async (page) => { await page.locator('main .tabs button').nth(1).click(); await page.waitForTimeout(1200); await top('main .tabs')(page); }));
  const enduro = races.find((x) => /Enduro/.test(x.event_name || x.name));
  if (enduro) await both('enduro-results', 'desk', at(`results/race/${enduro.id}`, 1800, top('main .tabs')));
  // ------------------------------------------------------------ sign-in
  const D = (await api('/drivers')).filter((d) => d.active);
  if (want('screen-signin', 'phone-signin')) {
    const s = await api('/live/signin', 'POST', { template_id: tpl('club-night').id, direction: 'cw' });
    const cls = s.classes?.[0]?.id;
    await api('/live/signin/entries', 'POST', { entries: D.slice(0, 14).map((d) => ({ driver_id: d.id, ...(cls ? { car_class_id: cls } : {}) })) });
    await both('screen-signin', 'tv', async (p, t) => { await url('/display?kiosk=1', 2500)(p); await look(p, t); });
    await both('phone-signin', 'guest', url('/signin'));
    await api('/live/signin', 'DELETE');
  }
  async function look(page, theme) {
    await page.evaluate((t) => { if (t === 'light') document.documentElement.dataset.look = 'light'; else delete document.documentElement.dataset.look; }, theme);
    await page.waitForTimeout(150);
  }

  // --------------------------------------------------------------- a race
  if (want('race-control', 'race-screen', 'screen-2', 'lane-screen', 'overlay', 'phone-hub', 'phone-live', 'phone-race-control', 'phone-race-screen', 'track-call', 'heat-review', 'phone-results')) {
    // Six names that read well in every language.
    const pick = ['Emma', 'Liam', 'Nadia', 'Dylan', 'Chantal', 'Wayne', 'Neil', 'Leigh', 'Deon', 'Gareth'].map((n) => D.find((d) => d.first_name === n)).filter(Boolean);
    const field = [...new Set([...pick, ...D])].slice(0, 10);
    const go = { shortMarshals: true, carsNotReady: true };
    await api('/events/adhoc', 'POST', { template_id: tpl('club-night').id, direction: 'cw', entries: field.map((d) => ({ driver_id: d.id })) });
    await api('/live/race/start', 'POST', go);
    await sleep(38000);
    await both('race-screen', 'tv', async (p, t) => { await url('/display?kiosk=1', 2200)(p); await look(p, t); });
    await both('race-control', 'desk', at('live', 1800));
    await both('screen-2', 'tv', url('/display?screen=2', 3000), ['dark']);
    await both('lane-screen', 'tv', url('/lane/1'), ['dark']);
    await both('overlay', 'tv', async (p) => { await url('/overlay', 2500)(p); await camera(p); }, ['dark']);
    await both('phone-hub', 'guest', url('/phone'));
    await both('phone-live', 'guest', url('/standings'));
    await both('phone-race-control', 'phone', url('/#/live', 2500));
    await both('phone-race-screen', 'phone', async (p, t) => { await url('/display?phone=1', 2200)(p); await look(p, t); }, ['dark']);
    await api('/live/trackcall', 'POST', {});
    await both('track-call', 'desk', at('live', 1500));
    await api('/live/resume', 'POST', {}).catch(() => {});
    if (want('heat-review')) {
      await api('/system', 'PUT', { simulator_speed: 10 });
      for (let i = 0; i < 90 && (await api('/live')).race?.phase !== 'review'; i++) await sleep(700);
      await both('heat-review', 'desk', at('live', 1500));
    }
    await both('phone-results', 'guest', url(`/results?race=${night.id}`));
  }
  await browser.close();
  srv.kill();
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(0);
})().catch((e) => { console.error(LANG, e); process.exit(1); });
