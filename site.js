(function () {
  'use strict';
  const root = document.documentElement, $ = (s, e = document) => [...e.querySelectorAll(s)];
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } } };

  // Look: automatic follows the device
  const light = matchMedia('(prefers-color-scheme: light)');
  function look(v) {
    root.dataset.look = v; root.dataset.theme = v === 'auto' ? (light.matches ? 'light' : 'dark') : v;
    $('[data-look]').forEach((b) => { if (b !== root) b.setAttribute('aria-pressed', b.dataset.look === v); });
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = root.dataset.theme === 'light' ? '#c8cdd3' : '#0a0c0f';
  }
  look(root.dataset.look || 'auto');
  light.addEventListener('change', () => look(root.dataset.look));
  $('button[data-look]').forEach((b) => b.addEventListener('click', () => { store.set('apex-look', b.dataset.look); look(b.dataset.look); b.closest('details').open = false; }));

  // Menu
  const nav = document.getElementById('nav'), burger = document.querySelector('.burger');
  const menu = (on) => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', (e) => { $('.dd[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; }); if (!e.target.closest('.top')) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('.dd[open]').forEach((d) => { d.open = false; }); menu(false); } });

  // Language: a choice is remembered; without one, a reader's own language is offered, never forced
  $('a[data-lang]').forEach((a) => a.addEventListener('click', () => store.set('apex-lang', a.dataset.lang)));
  const bar = document.querySelector('.suggest'), said = JSON.parse(bar.dataset.suggest);
  const mine = (navigator.languages || [navigator.language || '']).map((x) => x.slice(0, 2).toLowerCase()).find((x) => said[x] || x === root.lang);
  if (mine && mine !== root.lang && !store.get('apex-lang')) {
    const [text, go, close] = said[mine], a = document.createElement('a'), b = document.createElement('button');
    a.href = document.querySelector(`a[data-lang="${mine}"]`).getAttribute('href'); a.textContent = go; a.addEventListener('click', () => store.set('apex-lang', mine));
    b.type = 'button'; b.textContent = close; b.addEventListener('click', () => { store.set('apex-lang', root.lang); bar.hidden = true; });
    bar.lang = mine; bar.append(text + ' ', a, b); bar.hidden = false;
  }

  // Pictures, large
  let box;
  $('[data-lightbox]').forEach((b) => b.addEventListener('click', () => {
    const img = $('img', b).find((i) => i.offsetParent) || b.querySelector('img');
    if (!box) {
      box = document.createElement('dialog'); box.className = 'lightbox'; box.innerHTML = '<img alt=""><p></p><button type="button"></button>';
      box.querySelector('button').textContent = document.body.dataset.close; box.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') box.close(); }); document.body.append(box);
    }
    box.querySelector('img').src = img.src; box.querySelector('img').alt = img.alt; box.querySelector('p').textContent = img.alt; box.showModal();
  }));

  // Features: show one edition's
  const buttons = $('[data-filter]');
  buttons.forEach((b) => b.addEventListener('click', () => {
    buttons.forEach((x) => x.setAttribute('aria-pressed', x === b));
    const k = b.dataset.filter;
    $('.fsec').forEach((s) => { let n = 0; $('article', s).forEach((a) => { const on = k === 'all' || a.dataset.in.split(' ').includes(k); a.hidden = !on; n += on; }); s.hidden = !n || k === 'add'; });
    document.getElementById('addons').hidden = k !== 'all' && k !== 'add';
    $('.jump').forEach((n) => { n.hidden = k === 'add'; });
    $('.jump a').forEach((a) => { a.hidden = document.getElementById(a.hash.slice(1)).hidden; });
  }));

  // Timing: try it with your own lap
  const t = document.querySelector('[data-try]');
  if (t) {
    const o = (k) => t.querySelector(`[data-o=${k}]`), v = (k) => Number(t.querySelector(`[data-i=${k}]`).value), num = (n, d) => n.toLocaleString(root.lang, { minimumFractionDigits: d, maximumFractionDigits: d });
    const draw = () => { const e = v('err') / 100, lap = v('lap') / 10, way = e < 0 ? t.dataset.slow : t.dataset.fast;
      o('err').textContent = `${num(Math.abs(e), 2)} %${e ? ' ' + way : ''}`; o('lap').textContent = num(lap, 1) + ' s'; o('raw').textContent = num(lap * (1 + e / 100), 3); o('ok').textContent = num(lap, 3); o('heat').textContent = num(Math.abs(1.8 * e), 2) + ' s'; };
    t.addEventListener('input', draw); draw();
  }
})();
