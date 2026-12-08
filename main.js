/* Velora homepage — interactions & motion */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const page = $('#page');
  let lenis = null;
  const root = document.documentElement;
  let Z = 1, H = 812;

  /* ---------- fit 1440 design to the viewport ---------- */
  function fit() {
    Z = Math.min(1, innerWidth / 1440);
    page.style.zoom = Z === 1 ? '' : Z;
    H = innerHeight / Z;
    root.style.setProperty('--H', H + 'px');
  }
  fit();
  addEventListener('resize', () => { fit(); if (typeof setWord === 'function' && !document.querySelector('#caret.typing')) setWord(cur); onScroll(); });
  const rectOf = el => { const r = el.getBoundingClientRect(); return { top: r.top / Z, bottom: r.bottom / Z, height: r.height / Z }; };

  /* ---------- number formatting / counters ---------- */
  const fmt = (n, el) => (el.dataset.prefix || '') + Math.round(n).toLocaleString('en-US') + (el.dataset.suffix || '');
  function lockWidth(el, value) {
    el.style.minWidth = '';
    const keep = el.textContent;
    el.textContent = fmt(value, el);
    el.style.minWidth = el.getBoundingClientRect().width / Z + 'px';
    el.textContent = keep;
  }
  function tween(el, from, to, dur = 1400, delay = 0) {
    el._tw && cancelAnimationFrame(el._tw);
    el.textContent = fmt(from, el);
    const t0 = performance.now() + delay;
    const step = now => {
      const t = clamp((now - t0) / dur);
      el.textContent = fmt(lerp(from, to, easeOut(t)), el);
      if (t < 1) el._tw = requestAnimationFrame(step);
    };
    el._tw = requestAnimationFrame(step);
  }
  function countIn(container, delay = 250) {
    $$('[data-count]', container).forEach(el => {
      const to = +el.dataset.count;
      lockWidth(el, to);
      if (reduce) { el.textContent = fmt(to, el); return; }
      tween(el, 0, to, 1500, delay);
    });
  }
  /* replay the stagger animation of a container */
  function play(container, base = 0) {
    $$('.u', container).forEach((el, i) => { el.style.setProperty('--i', i); el.style.setProperty('--base', base + 'ms'); });
    container.classList.remove('play'); void container.offsetWidth; container.classList.add('play');
    countIn(container, base + 250);
  }

  /* =========================================================
     HERO — intro + rotating product
     ========================================================= */
  const typedEl = $('#typed'), caret = $('#caret');
  const words = { fr: 'fundraising', dm: 'donor management' };
  const apps = { fr: $('.app-fr'), dm: $('.app-dm') };
  const notifs = { fr: $('[data-notif="fr"]'), dm: $('[data-notif="dm"]') };
  const order = ['fr', 'dm'];
  const CYCLE = 5000;
  let heroIdx = 0, heroTimers = [], heroVisible = true, heroRunning = false, cycleTimer = null;

  $$('#frBars .day').forEach((d, j) => d.style.setProperty('--j', j));
  $$('.bars5 i').forEach((b, n) => b.style.setProperty('--n', n));

  const later = (fn, ms) => heroTimers.push(setTimeout(fn, ms));
  const clearHero = () => { heroTimers.forEach(clearTimeout); heroTimers = []; };

  function resetApp(p) {
    if (p === 'fr') {
      const a = $('#frAmount'); a.dataset.count = 38320;
      $('#frDonors').dataset.count = 411;
      $('#frProg').style.setProperty('--w', '576.4px');
      const last = $('#frBars .day:last-child .on'); last.style.height = '47.729px';
    } else {
      $('#dmDon').dataset.count = 127; $('#dmRev').dataset.count = 24760;
      const r = $('#dmNewRow'); r.classList.add('collapsed'); r.classList.remove('flash');
    }
  }
  function updateApp(p) {           // the "new gift" lands
    if (p === 'fr') {
      tween($('#frAmount'), 38320, 38420, 900);
      tween($('#frDonors'), 411, 412, 600);
      const g = $('#frProg'); g.style.setProperty('--w', '577.885px'); g.classList.remove('bump'); void g.offsetWidth; g.classList.add('bump');
      $('#frBars .day:last-child .on').style.height = '58px';
    } else {
      tween($('#dmDon'), 127, 128, 600);
      tween($('#dmRev'), 24760, 24860, 900);
      const r = $('#dmNewRow'); r.classList.remove('collapsed'); r.classList.add('flash');
      setTimeout(() => r.classList.remove('flash'), 1800);
    }
  }
  function showApp(p) {
    clearHero();
    Object.entries(apps).forEach(([k, el]) => el.classList.toggle('is-active', k === p));
    Object.values(notifs).forEach(n => n.classList.remove('is-in'));
    resetApp(p);
    play(apps[p], 120);
    later(() => notifs[p].classList.add('is-in'), 2500);
    later(() => updateApp(p), 3000);
  }
  /* word swap: the caret deletes the old word letter by letter, then types the new one.
     The word box glides to each new width, so the centred line never jumps. */
  const meas = document.createElement('span');
  meas.className = 'typed typed-measure'; meas.setAttribute('aria-hidden', 'true');
  typedEl.parentNode.appendChild(meas);
  function layout(word) {                       // width of every prefix + each letter's x (for one continuous gradient)
    meas.innerHTML = [...word].map(ch => `<span class="ch">${ch}</span>`).join('');
    const x0 = meas.getBoundingClientRect().left, cs = $$('.ch', meas);
    const pad = parseFloat(getComputedStyle(cs[0]).paddingLeft) || 0;
    const xs = cs.map(c => (c.getBoundingClientRect().left - x0) / Z + pad);
    const ws = cs.map(c => (c.getBoundingClientRect().right - x0) / Z - pad);
    return { xs, ws, full: ws[ws.length - 1] };
  }
  function letter(ch, x, full) {
    const s = document.createElement('span');
    s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
    s.style.backgroundSize = (full + 80) + 'px 100%';   // room for the last italic glyph's overhang s.style.backgroundPosition = `${-x}px 0`;
    return s;
  }
  let cur = 'fundraising', curL = null;
  function setWord(word) {
    curL = layout(word); cur = word;
    typedEl.innerHTML = ''; [...word].forEach((ch, i) => typedEl.appendChild(letter(ch, curL.xs[i], curL.full)));
    typedEl.style.width = curL.full + 'px';
    typedEl.setAttribute('aria-label', word);
  }
  async function retype(word) {
    caret.classList.add('on', 'typing');
    // delete
    const cs = $$('.ch', typedEl);
    for (let i = cs.length - 1; i >= 0; i--) {
      cs[i].classList.add('out');
      typedEl.style.setProperty('--step', '30ms');
      typedEl.style.width = (i ? curL.ws[i - 1] : 0) + 'px';
      await wait(30);
      setTimeout(() => cs[i].remove(), 200);
    }
    await wait(160);
    // type
    const L = layout(word);
    typedEl.setAttribute('aria-label', word);
    for (let i = 0; i < word.length; i++) {
      const s = letter(word[i], L.xs[i], L.full);
      s.classList.add('pre'); typedEl.appendChild(s);
      const step = word[i] === ' ' ? 30 : 46;
      typedEl.style.setProperty('--step', step + 'ms');
      typedEl.style.width = L.ws[i] + 'px';
      requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove('pre')));
      await wait(step);
    }
    cur = word; curL = L;
    caret.classList.remove('typing');
    await wait(1200);
    caret.classList.remove('on');
  }
  setWord('fundraising');
  function nextHero() {
    heroIdx = (heroIdx + 1) % order.length;
    const p = order[heroIdx];
    retype(words[p]);
    setTimeout(() => showApp(p), 420);
    scheduleHero();
  }
  function scheduleHero() {
    clearTimeout(cycleTimer);
    if (!heroVisible || document.hidden || reduce) { heroRunning = false; return; }
    heroRunning = true;
    cycleTimer = setTimeout(nextHero, CYCLE);
  }
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    if (heroVisible && !heroRunning && started) scheduleHero();
    if (!heroVisible) { clearTimeout(cycleTimer); heroRunning = false; }
  }).observe($('#heroVisual'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && started) scheduleHero(); else clearTimeout(cycleTimer); });

  document.addEventListener('transitionend', e => {
    const t = e.target;
    if ((e.propertyName === 'mask-position' || e.propertyName === '-webkit-mask-position') && t.classList && (t.classList.contains('airy') || t.classList.contains('blind-in'))) t.classList.add('done');
  });
  let started = false;
  const loaded = new Promise(r => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));
  async function intro() {
    try { await Promise.race([Promise.all([document.fonts.ready, loaded]), wait(4000)]); } catch (e) {}
    try { await Promise.all($$('.hero img').map(i => i.decode().catch(() => {}))); } catch (e) {}
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await wait(120);
    setWord(cur);
    document.body.classList.remove('is-loading');
    requestAnimationFrame(() => document.body.classList.add('is-ready'));
    await wait(reduce ? 0 : 1250);
    showApp('fr');
    started = true;
    scheduleHero();
  }

  /* =========================================================
     LINE PULSES (pink light travelling along strokes)
     ========================================================= */
  const SVGNS = 'http://www.w3.org/2000/svg';
  const groups = {};
  function addPulses(shape, host, { dur = 4200, delay = 0, reverse = false, color = '#e55a7f', core = '#f27a99', width = 1, len = .1, group = 'x', op = 1 } = {}) {
    const d = shape.getAttribute('d');
    const layers = [[2.4, .07], [1.8, .1], [1.25, .14], [.75, .22], [.35, .4]].map(([m, o], i) => ({ L: len * m, w: width, o: o * op, c: i === 4 ? core : color }));
    layers.forEach(({ L, w, o, c }) => {
      let el;
      if (shape.tagName === 'line') {
        el = document.createElementNS(SVGNS, 'line');
        ['x1', 'y1', 'x2', 'y2'].forEach(a => el.setAttribute(a, shape.getAttribute(a)));
      } else { el = document.createElementNS(SVGNS, 'path'); el.setAttribute('d', d); }
      el.setAttribute('pathLength', '1');
      el.setAttribute('class', 'pulse');
      el.setAttribute('stroke', c); el.setAttribute('stroke-width', w); el.setAttribute('stroke-opacity', o);
      el.setAttribute('stroke-dasharray', `${L} 3`);
      host.appendChild(el);
      if (reduce) { el.remove(); return; }
      const a = L / 2 + .02, b = L / 2 - 1.02;
      const an = el.animate([
        { offset: 0, strokeDashoffset: reverse ? b : a, opacity: 0 },
        { offset: .14, opacity: 1 },
        { offset: .8, opacity: 1 },
        { offset: 1, strokeDashoffset: reverse ? a : b, opacity: 0 }],
        { duration: dur, delay, iterations: Infinity, easing: 'linear', fill: 'both' });
      (groups[group] = groups[group] || []).push(an);
    });
  }
  // values: 4 lines flowing down into the Velora symbol
  /* soft flows: a moving gradient band along each line (blurred edges by nature, no per-frame JS) */
  let flowId = 0;
  const flows = [], flowOn = {};
  (function flowLoop(t) {
    requestAnimationFrame(flowLoop);
    if (reduce) return;
    for (const f of flows) {
      if (!flowOn[f.group]) continue;
      const v = (((t / 1000) * f.speed + f.off) % f.period) * f.dir;
      f.g.setAttribute('gradientTransform', f.axis === 'x' ? `translate(${v.toFixed(1)} 0)` : `translate(0 ${v.toFixed(1)})`);
    }
  })(0);
  /* A travelling segment styled like the Figma "glowing lines": edge colour at 0 → bright core → edge colour at 0.
     band = segment length (px), period = distance between segments on one line (px), speed in px/s. */
  function addFlow(shape, svg, { edge = '#e55a7f', core = '#ffc3d3', peak = 1, band = 200, period = 1100, speed = 110, width = 1.2, axis = 'y', dir = 1, begin = 0, group = 'x' } = {}) {
    let defs = svg.querySelector('defs');
    if (!defs) { defs = document.createElementNS(SVGNS, 'defs'); svg.prepend(defs); }
    const id = 'flow' + (++flowId);
    const g = document.createElementNS(SVGNS, 'linearGradient');
    g.setAttribute('id', id); g.setAttribute('gradientUnits', 'userSpaceOnUse'); g.setAttribute('spreadMethod', 'repeat');
    g.setAttribute('x1', 0); g.setAttribute('y1', 0);
    g.setAttribute('x2', axis === 'x' ? period : 0); g.setAttribute('y2', axis === 'y' ? period : 0);
    const f = band / period;
    [[0, edge, 0], [.5 - f / 2, edge, 0], [.5, core, peak], [.5 + f / 2, edge, 0], [1, edge, 0]].forEach(([o, col, a]) => {
      const s = document.createElementNS(SVGNS, 'stop');
      s.setAttribute('offset', o); s.setAttribute('stop-color', col); s.setAttribute('stop-opacity', a);
      g.appendChild(s);
    });
    flows.push({ g, axis, period, speed, dir, off: begin * speed, group });
    defs.appendChild(g);
    const c = shape.cloneNode(false);
    ['data-pulse', 'data-flow', 'class', 'pathLength', 'stroke-dasharray', 'stroke-dashoffset'].forEach(a => c.removeAttribute(a));
    c.setAttribute('stroke', `url(#${id})`); c.setAttribute('stroke-opacity', 1); c.setAttribute('stroke-width', width);
    c.setAttribute('fill', 'none'); c.setAttribute('stroke-linecap', 'round');
    c.setAttribute('class', 'pulse flow');
    svg.appendChild(c);
    (groups[group] = groups[group] || new Set()).add(svg);
  }
  // values: pink segments falling down the four lines into the Velora symbol (as in Figma)
  $$('#vLines path[data-pulse]').forEach((p, i) => addFlow(p, $('#vLines'), { band: 190, period: 1200, speed: 120, begin: i * 2.6 + (i % 2) * 1.3, group: 'values' }));
  // stage: the same segments finishing their way into the symbol
  $$('#sLines g:first-child path').forEach((p, i) => addFlow(p, $('#sLines'), { band: 120, period: 520, speed: 120, begin: i * 1.2, group: 'stage' }));
  // products: lines stay exactly as in Figma; soft white segments travel along them toward the symbol, and out along the beam
  $$('.pr-lines .vec path, .pr-lines .beam line').forEach((p, i) => {
    p.classList.add('base'); p.setAttribute('pathLength', '1');
    const beam = p.tagName === 'line';
    addFlow(p, p.ownerSVGElement, beam
      ? { edge: '#ffffff', core: '#ffffff', peak: .6, band: 240, period: 1500, speed: 130, width: 1.5, axis: 'x', begin: 3, group: 'products' }
      : { edge: '#ffffff', core: '#ffffff', peak: .7, band: 240, period: 900, speed: 110, width: 1.2, begin: i * 3.1, group: 'products' });
  });
  var setGroup = (g, on) => { flowOn[g] = on; };
  new IntersectionObserver(([e]) => setGroup('values', e.isIntersecting)).observe($('#values'));
  const jObs = new IntersectionObserver(([e]) => { setGroup('stage', e.isIntersecting); setGroup('products', e.isIntersecting && live); if (!e.isIntersecting) aur.set(false); });
  jObs.observe($('#journey'));

  /* aurora: tiny canvas, upscaled by the browser = naturally soft. Blobs drift on layered sine paths */
  const aur = (() => {
    const cv = $('#aurCanvas'), cx = cv.getContext('2d'), CW = cv.width, CH = cv.height;
    const cols = [[230, 89, 70], [229, 90, 127], [244, 167, 186], [229, 90, 127], [255, 195, 211], [230, 89, 70], [229, 90, 127]];
    const blobs = cols.map((c, i) => ({ c, x: .1 + i * .14, sp: .6 + (i % 3) * .25, ph: i * 1.7, r: .55 + (i % 2) * .25, a: i === 4 ? .3 : .46 }));
    let on = false, raf = 0, last = 0;
    const draw = t => {
      raf = requestAnimationFrame(draw);
      if (t - last < 33) return; last = t;            // ~30 fps is plenty for a slow glow
      const s = t / 1000;
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, CW, CH);
      cx.globalCompositeOperation = 'lighter';
      blobs.forEach(b => {
        const x = (b.x + .09 * Math.sin(s * .21 * b.sp + b.ph) + .05 * Math.sin(s * .53 * b.sp + b.ph * 2.3)) * CW;
        const lift = .5 + .5 * Math.sin(s * .37 * b.sp + b.ph * 1.3);            // breathing upwards, like a flame
        const y = CH * (1.05 - .18 * lift);
        const rx = CH * b.r * (1.6 + .5 * Math.sin(s * .29 + b.ph));
        const ry = CH * b.r * (.55 + .35 * lift);
        const rot = .35 * Math.sin(s * .17 * b.sp + b.ph);
        cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(rx / ry, 1);
        const g = cx.createRadialGradient(0, 0, 0, 0, 0, ry);
        const [r, gg, bb] = b.c, a = b.a * (.75 + .25 * Math.sin(s * .45 * b.sp + b.ph));
        g.addColorStop(0, `rgba(${r},${gg},${bb},${a})`); g.addColorStop(.55, `rgba(${r},${gg},${bb},${a * .45})`); g.addColorStop(1, `rgba(${r},${gg},${bb},0)`);
        cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, ry, 0, Math.PI * 2); cx.fill(); cx.restore();
      });
    };
    draw(0); cancelAnimationFrame(raf);
    return { set(v) { if (v === on || reduce) return; on = v; v ? (raf = requestAnimationFrame(draw)) : cancelAnimationFrame(raf); } };
  })();

  /* static film-grain layer for the aurora (generated once) */
  (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 160;
    const cx = cv.getContext('2d'), im = cx.createImageData(160, 160);
    for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 26; }
    cx.putImageData(im, 0, 0);
    $('#aurNoise').style.backgroundImage = `url(${cv.toDataURL()})`;
  })();

  /* =========================================================
     REVEALS (cards, headings)
     ========================================================= */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('.vcard').forEach(el => io.observe(el));

  /* =========================================================
     PRODUCTS (tabs, copy, visuals)
     ========================================================= */
  const ptabs = $('#ptabs'), tabs = $$('.pt', ptabs);
  const prCopy = $('#prCopy'), pvStack = $('#pvStack'), products = $('#products');
  prCopy.append($('#tpl-copy').content.cloneNode(true));
  pvStack.append($('#tpl-visual').content.cloneNode(true));
  $$('.mini-bars i', pvStack).forEach((b, j) => b.style.setProperty('--j', j));
  const PORDER = ['fr', 'dm'];   // Fund Accounting, Grant Management, Mission Assistant: not designed yet, tabs disabled
  const TAB_MS = 8000;
  let active = 'fr', tabTimer = null, live = false, streamT = null;

  function setStackHeight() {
    const v = $(`.pv[data-p="${active}"]`, pvStack);
    if (v) pvStack.style.setProperty('--ph', v.offsetHeight + 'px');
  }
  function setProduct(p, { replay = true } = {}) {
    active = p;
    tabs.forEach(t => { const on = t.dataset.p === p; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); t.classList.remove('run'); });
    $$('.pc', prCopy).forEach(c => c.classList.toggle('is-active', c.dataset.p === p));
    $$('.pv', pvStack).forEach(v => v.classList.toggle('is-active', v.dataset.p === p));
    setStackHeight();
    if (replay) play($(`.pv[data-p="${p}"]`, pvStack), 200);
    if (live) runTimer();
  }
  function runTimer() {
    clearTimeout(tabTimer);
    const t = tabs.find(x => x.dataset.p === active);
    t.classList.remove('run'); void t.offsetWidth;
    t.style.setProperty('--dur', TAB_MS + 'ms');
    t.classList.add('run');
    tabTimer = setTimeout(() => setProduct(PORDER[(PORDER.indexOf(active) + 1) % PORDER.length]), TAB_MS);
  }
  function setLive(on) {
    if (on === live) return;
    live = on;
    products.classList.toggle('is-live', on);
    clearTimeout(streamT);
    if (on) setGroup('products', true); else setGroup('products', false);
    ptabs.classList.toggle('is-live', on);
    $$('.airy', products).forEach(a => a.parentElement.classList.toggle('is-in', on));
    if (on) { setProduct(active); }
    else { clearTimeout(tabTimer); tabs.forEach(t => t.classList.remove('run')); }
  }
  tabs.forEach(t => t.addEventListener('click', () => {
    if (t.classList.contains('is-disabled')) return;
    if (live) { setProduct(t.dataset.p); return; }
    active = t.dataset.p;            // before products arrive: jump to the products state
    const j = $('#journey'), top = j.getBoundingClientRect().top + scrollY - jShift * Z;
    lenis ? lenis.scrollTo(top + JOURNEY.E * Z) : scrollTo({ top: top + JOURNEY.E * Z, behavior: 'smooth' });
  }));
  setProduct('fr', { replay: false });

  /* =========================================================
     SCROLL ENGINE
     ========================================================= */
  const JOURNEY = {};
  const LAG = .4, LAG_FROM = 340, TOOLS_UP = 124;   // symbol + title + icons are centred as one group: symbol centre = mid - 124                       // the symbol starts trailing when the stage top is 500px from the top
  function computeJourney() {
    const mid = H / 2, pin = (286 + LAG * LAG_FROM - (mid - TOOLS_UP)) / (1 - LAG);   // d at which the symbol reaches its spot
    Object.assign(JOURNEY, { pin, A: pin - 20, B0: pin - 20, B1: pin + 200 });   // icon sets change on a timer while the block is on screen
    JOURNEY.C0 = JOURNEY.B1; JOURNEY.C1 = JOURNEY.C0 + 220;
    JOURNEY.D0 = JOURNEY.C1 + 10; JOURNEY.D1 = JOURNEY.D0 + 410; JOURNEY.E = JOURNEY.D1 + 60;
    root.style.setProperty('--JH', (JOURNEY.D1 + 260) + 'px');
    root.style.setProperty('--mid', mid + 'px');
    computeValues();
  }
  /* values (storyboard): the title pins at the screen centre while /01 /02 /03 scroll past it.
     Card positions follow the storyboard; the stack moves faster than the page (ease in/out)
     so the section needs less scroll. VAL.E is the scroll that is saved. */
  const VAL = {}, T_NAT = 380, G = [0, 344, 794], DELTA = [.08, -.05, 0];
  function computeValues() {
    const mid = H / 2, sPin = mid - T_NAT, q0 = sPin - H * .6;
    let Hv = 900, E = 0, ex0 = 0, W = 1;
    for (let i = 0; i < 300; i++) {
      W = sPin + Hv - q0; E = .9 * W;
      ex0 = E * smooth(-q0 / W);
      Hv = .7 * Hv + .3 * (1516 - E + ex0);
    }
    W = sPin + Hv - q0;
    const P = q => q + E * smooth((q - q0) / W) - ex0;           // stack progress at page scroll q
    let lo = 0, hi = 4000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (P(m) < 490) ? lo = m : hi = m; }
    Object.assign(VAL, { sPin, q0, W, E, ex0, Hv, qRel: lo });   // qRel: /02 touches the title
    values.style.height = Hv.toFixed(1) + 'px';
    vpxEls.forEach(p => p.el.style.top = (p.top * Hv / 1019).toFixed(1) + 'px');
  }
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const values = $('#values'), vLines = $('#vLines');
  const vpxEls = $$('.v-px .px').map(el => ({ el, top: parseFloat(el.style.top) }));
  computeJourney();
  addEventListener('resize', () => { computeJourney(); onScroll(); });
  const heroVisual = $('#heroVisual'), vTitle = $('#vTitle');
  const journey = $('#journey'), stage = $('#stage'), floatIcon = $('#floatIcon'), toolsTitle = $('#toolsTitle'), sLines = $('#sLines');
  const combos = [[0, 1, 2, 3, 4], [0, 1, 3, 4], [0, 2], [1, 2, 3], [2, 3, 4], [0, 4], [0, 1, 2, 3, 4]];
  let comboIdx = 0, comboTimer = null, inCombos = false;
  function applyCombo(set) { tabs.forEach((t, i) => t.classList.toggle('is-off', !set.includes(i))); }
  function startCombos() {
    if (inCombos) return; inCombos = true;
    const tick = () => { comboIdx = (comboIdx + 1) % combos.length; applyCombo(combos[comboIdx]); comboTimer = setTimeout(tick, 1500); };
    comboTimer = setTimeout(tick, 700);
  }
  function stopCombos() { if (!inCombos) return; inCombos = false; clearTimeout(comboTimer); comboIdx = 0; applyCombo(combos[0]); }

  let smoothD = null, lastY = scrollY, jShift = 0;
  const hdr = $('#hdr'), vcards = $$('.vcard');
  // viewport y = s*(1+k) + b  (s = top of the values section). Title moves at 35% speed, cards at ~150%
  // 02 slower, 03 fast enough to catch it up
  const vpx = $$('.v-px .px').map(el => ({ el, k: (Math.random() * 0.9 - 0.35) }));   // -0.35 .. 0.55 of page speed                    // title: flows in, holds at screen centre, then leaves
  function onScroll() {
    /* header: hide on the way down, show on the way up */
    const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) > 3) { hdr.classList.toggle('is-hidden', dy > 0 && y > 120); lastY = y; }

    /* hero visual narrows to the 1200 container as it leaves */
    const hv = rectOf(heroVisual);
    const hp = easeIO(range(H - hv.bottom, 10, H - 220));
    const hw = heroVisual.offsetWidth;
    const target = Math.min(innerWidth / Z, 1440) - 44;   // header container: 22px side padding
    heroVisual.style.setProperty('--hx', (hp * Math.max(0, (hw - target) / 2)).toFixed(2) + 'px');
    heroVisual.style.setProperty('--hc', (1 - hp).toFixed(3));

    /* values: storyboard — title pinned at the centre, cards pass it, the symbol trails /03 */
    const vr = rectOf(values);
    const s = vr.top, mid = H / 2, V = VAL;
    const q = V.sPin - s;                                   // page scroll since the title pinned
    const ex = V.E * smooth((q - V.q0) / V.W);              // extra travel of the card stack
    const P = q + ex - V.ex0;                               // stack progress since the pin
    const ys = G.map((g, i) => { const y = mid + 224 + g - P; return y + DELTA[i] * (y - mid); });
    vcards.forEach((c, i) => c.style.setProperty('--cy', (ys[i] - s).toFixed(1) + 'px'));
    let tc = mid;
    if (q <= 0) tc = s + T_NAT;
    else if (q > V.qRel) tc = mid - (q - V.qRel) * .8;   // /02 reaches the title: it drifts up at 80% of the scroll and is gone by the time /03 has passed
    vTitle.style.setProperty('--ty', (tc - s - 470).toFixed(1) + 'px');
    const jTop = mid + 1136 - P;                            // journey (symbol stage) top in the viewport
    jShift = jTop - (s + V.Hv);
    journey.style.transform = jShift > .05 ? `translateY(${jShift.toFixed(1)}px)` : '';
    values.style.setProperty('--gap', Math.max(0, jShift).toFixed(1) + 'px');
    const lTop = jTop - 2208;                               // svg top (lines end 231px into the stage)
    vLines.style.transform = `translateY(${(lTop - s).toFixed(1)}px)`;
    vLines.style.clipPath = `inset(${Math.max(0, s + 10 - lTop).toFixed(1)}px 0 0 0)`;
    vpx.forEach(({ el, k }) => el.style.setProperty('--py', (k * vr.top).toFixed(1) + 'px'));
    if (tc < H * .9) vTitle.classList.add('is-in');
    tick();
  }

  function tick() {
    const target = -rectOf(journey).top;           // px scrolled inside the journey
    if (smoothD === null || reduce || lenis) smoothD = target;   // Lenis already smooths the scroll
    smoothD += (target - smoothD) * 0.18;
    if (Math.abs(target - smoothD) < .1) smoothD = target;
    renderJourney(smoothD);
    if (smoothD !== target) requestAnimationFrame(tick);
  }

  function renderJourney(d) {
    const J = JOURNEY;
    /* line hand-off from the values section into the stage */
    const mid = H / 2, u = -d;                                          // u: journey top in the viewport
    const iconY = Math.max(mid - TOOLS_UP, u + 286 + LAG * Math.max(0, LAG_FROM - u)); // symbol centre in the viewport (before C/D)
    const vs = Math.max(0, u);                                          // stage top in the viewport
    const lineTop = Math.max(0, 230 - Math.max(d, 0)), lineBot = iconY - vs - 56;
    sLines.style.setProperty('--T', lineTop.toFixed(1) + 'px');
    sLines.style.setProperty('--B', Math.max(lineTop, lineBot).toFixed(1) + 'px');

    /* A: title + icons appear */
    const shown = d > J.A;
    toolsTitle.classList.toggle('is-in', shown);
    ptabs.classList.toggle('is-shown', shown);
    floatIcon.classList.toggle('glow', iconY <= mid - TOOLS_UP + 1);

    /* B: icon sets change */
    (d > J.A && d < J.C0) ? startCombos() : stopCombos();

    /* C: title out, icons → labelled bar, symbol settles */
    const c = easeIO(range(d, J.C0, J.C1));
    ptabs.classList.toggle('mode-bar', c > .3);
    ptabs.classList.toggle('mode-icons', c <= .3);
    toolsTitle.style.setProperty('--tto', (1 - clamp(c * 1.7)).toFixed(3));
    toolsTitle.style.setProperty('--tty', (-24 * c).toFixed(1) + 'px');
    sLines.style.setProperty('--slo', (1 - clamp(c * 2)).toFixed(3));

    /* D: dark products section rolls in under the symbol + bar */
    const k = easeIO(range(d, J.D0, J.D1));
    products.style.setProperty('--py', ((1 - k) * H).toFixed(1) + 'px');
    const W = products.offsetWidth || 1440;
    products.style.setProperty('--psx', (1 - (32 * (1 - k)) / W).toFixed(5));
    $('.products-bg').style.borderRadius = (4 * (1 - k)).toFixed(2) + 'px';
    floatIcon.classList.toggle('glow-dark', k > .5);
    aur.set(k > 0.02);

    const size = lerp(112, 96, c);
    const cy = lerp(lerp(iconY - vs, mid - 38, c), mid + 14, k);
    floatIcon.style.transform = `translateY(${(cy - size / 2).toFixed(1)}px) scale(${(size / 112).toFixed(4)})`;
    const barH = c > .3 ? 52 : 64;
    const by = lerp(lerp(mid + 150, mid + 149, c), H - 40 - 26, k) - barH / 2;
    ptabs.style.transform = `translate(-50%, ${by.toFixed(1)}px)`;
    // recolour at once when the bar meets the dark panel (no half-grey state)
    const darkTop = (1 - k) * H;
    ptabs.classList.toggle('on-dark', k > .001 && darkTop <= by + barH / 2);

    /* E: products live */
    if (k > .995) setLive(true); else if (k < .5) setLive(false);
  }

  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .9, smoothWheel: true });
    lenis.on('scroll', onScroll);
    const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  } else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('load', () => { setStackHeight(); onScroll(); });
  onScroll();
  intro();
})();
