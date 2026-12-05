/* ===== Liquid Glass · iOS 27 — lg.js: рефракція країв + «рідкі» взаємодії =====
   Рефракція = SVG feDisplacementMap у backdrop-filter → лише Chromium
   (Chrome, Samsung Internet, Android WebView). Деінде просто нічого не робить. */
(() => {
  const ua = navigator.userAgent;
  const canRefract = /Chrome\/\d+/.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua)
    && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg', cache = new Map();
  let svg, uid = 0;
  const svgEl = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

  // Карта зміщення: R/G = зсув по X/Y (128 = 0). Зсув спрямований усередину й
  // найсильніший біля краю (опукла лінза); центр лишається пласким.
  function displacementMap(w, h, r, bezel) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data, hw = w / 2, hh = h / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5 - hw, py = y + .5 - hh, qx = Math.abs(px) - (hw - r), qy = Math.abs(py) - (hh - r);
      const dist = r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
      let nx = 0, ny = 0, m = 0;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l; } else if (qx > qy) nx = 1; else ny = 1;
      nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1;
      if (dist >= 0 && dist < bezel) { const t = 1 - dist / bezel; m = t * t * (1.4 - .4 * t); }
      const i = (y * w + x) * 4; d[i] = 128 - nx * m * 127; d[i + 1] = 128 - ny * m * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  function filterFor(w, h, r, bezel, scale) {
    const key = [w, h, r, bezel, scale].join('_');
    if (cache.has(key)) return cache.get(key);
    if (!svg) { svg = svgEl('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }); document.body.append(svg); }
    const id = 'lg-f' + ++uid, box = { x: 0, y: 0, width: w, height: h };
    const f = svgEl('filter', { id, ...box, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    f.append(
      svgEl('feImage', { href: displacementMap(w, h, r, bezel), ...box, preserveAspectRatio: 'none', result: 'map' }),
      svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G' }));
    svg.append(f); cache.set(key, id);
    return id;
  }

  // Вимикач лінзи з налаштувань застосунку (<html data-lens="off">)
  const lensOff = () => document.documentElement.dataset.lens === 'off';

  function refract(g) {
    if (!canRefract || g.dataset.lgRefract === 'off') return;
    if (lensOff()) { g.style.removeProperty('--lg-refraction'); return; }
    const w = Math.round(g.offsetWidth), h = Math.round(g.offsetHeight);
    if (!w || !h) return;
    const r = Math.min(parseFloat(getComputedStyle(g).borderTopLeftRadius) || 0, w / 2, h / 2);
    const bezel = +g.dataset.lgBezel || Math.round(Math.max(8, Math.min(28, Math.min(w, h) * .36))); // більший елемент — сильніша лінза
    const scale = +g.dataset.lgScale || Math.round(bezel * 2.6);
    g.style.setProperty('--lg-refraction', `url(#${filterFor(w, h, Math.round(r), bezel, scale)})`);
  }

  // натискання: пружинне збільшення + світло з точки дотику
  function pressable(g) {
    const at = (e) => { const b = g.getBoundingClientRect(); g.style.setProperty('--px', e.clientX - b.left + 'px'); g.style.setProperty('--py', e.clientY - b.top + 'px'); };
    g.addEventListener('pointerdown', (e) => { at(e); g.classList.add('is-pressed'); });
    g.addEventListener('pointermove', (e) => g.classList.contains('is-pressed') && at(e));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => g.addEventListener(t, () => g.classList.remove('is-pressed')));
  }

  // таб-бар: «крапля» виділення перетікає між вкладками на пружині
  function tabbar(bar) {
    const pill = document.createElement('i');
    pill.className = 'tab-pill'; bar.prepend(pill); bar.classList.add('has-pill');
    const move = (tab, instant) => {
      pill.style.transition = instant ? 'none' : '';
      pill.style.width = tab.offsetWidth + 'px';
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      if (!instant && pill.animate) pill.animate([{ scale: '1 1' }, { scale: '1.12 .9' }, { scale: '1 1' }], { duration: 450, easing: 'ease-out' });
    };
    bar._lgMove = move;
    if (!bar.dataset.manual) bar.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
      bar.querySelector('.tab.is-active')?.classList.remove('is-active');
      t.classList.add('is-active'); move(t);
    }));
    const a = bar.querySelector('.tab.is-active'); if (a) move(a, true);
  }

  // перемикач: під пальцем — скляна лінза, відпустив — перемкнувся
  function toggle(sw) {
    sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', sw.classList.contains('is-on'));
    sw.addEventListener('pointerdown', () => sw.classList.add('is-pressed'));
    ['pointercancel', 'pointerleave'].forEach((t) => sw.addEventListener(t, () => sw.classList.remove('is-pressed')));
    sw.addEventListener('pointerup', () => {
      sw.classList.remove('is-pressed');
      sw.setAttribute('aria-checked', sw.classList.toggle('is-on'));
      sw.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  // iOS 27: рівний тулбар з'являється, коли контент заїхав під верхні кнопки
  function scrollEdge(scroller, edge) {
    const upd = () => edge.classList.toggle('is-hidden', scroller.scrollTop < 4);
    scroller.addEventListener('scroll', upd, { passive: true }); upd();
  }

  const ro = 'ResizeObserver' in window ? new ResizeObserver((es) => es.forEach((e) => refract(e.target))) : null;
  function init(root = document) {
    const all = [];
    if (root.matches && root.matches('.glass:not([data-lg])')) all.push(root);
    root.querySelectorAll('.glass:not([data-lg])').forEach((g) => all.push(g));
    all.forEach((g) => { g.dataset.lg = ''; refract(g); ro?.observe(g); if (g.classList.contains('is-pressable')) pressable(g); });
    root.querySelectorAll('.tabbar:not(.has-pill)').forEach(tabbar);
    root.querySelectorAll('.switch:not([role])').forEach(toggle);
    root.querySelectorAll('[data-scroll-edge]').forEach((s) => { const e = document.querySelector(s.dataset.scrollEdge); if (e) scrollEdge(s, e); });
  }
  function refreshAll() { document.querySelectorAll('.glass[data-lg]').forEach(refract); }
  window.LiquidGlass = { init, refract, refreshAll, canRefract };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => init()) : init();
})();
