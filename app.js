/* Brew — app (UI over the 3D stage) */
const METHODS = window.METHODS;
const LIQUIDS = window.LIQUIDS;
const byId = Object.fromEntries(METHODS.map(m => [m.id, m]));

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const tabbar = $('#tabbar');

/* ───────── storage ───────── */
const store = {
  get(k, d) { try { const v = localStorage.getItem('brew:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('brew:' + k, JSON.stringify(v)); } catch { /* private mode */ } }
};
const settings = Object.assign({ sound: true, haptics: true, awake: true }, store.get('settings', {}));
const saveSettings = () => store.set('settings', settings);
let journal = store.get('journal', []);
const saveJournal = () => store.set('journal', journal);
const ui = Object.assign({ kind: 'coffee', idx: { coffee: 0, tea: 0 }, hintSeen: false }, store.get('ui', {}));
const saveUI = () => store.set('ui', ui);
const config = {};
const cfg = id => (config[id] ||= { cups: 1, strength: 1 });

/* ───────── helpers ───────── */
const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const plural = (n, one, many) => (n === 1 ? one : many);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const ICON = {
  back: '<svg class="icon" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  prev: '<svg class="icon" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6"/></svg>',
  next: '<svg class="icon" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6"/></svg>',
  close: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg class="icon" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  play: '<svg class="icon" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
  pause: '<svg class="icon" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
  skip: '<svg class="icon" viewBox="0 0 24 24"><path d="M6 6l8 6-8 6V6Z"/><path d="M18 6v12"/></svg>',
  restart: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>',
  drop: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/></svg>',
  temp: '<svg class="icon icon-s" viewBox="0 0 24 24"><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0Z"/></svg>',
  scale: '<svg class="icon icon-s" viewBox="0 0 24 24"><rect x="3" y="12" width="18" height="8" rx="2"/><path d="M8 12V9a4 4 0 0 1 8 0v3"/></svg>',
  water: '<svg class="icon icon-s" viewBox="0 0 24 24"><path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/></svg>',
  grind: '<svg class="icon icon-s" viewBox="0 0 24 24"><circle cx="7" cy="16" r="2"/><circle cx="14" cy="15" r="3"/><circle cx="10" cy="8" r="1.5"/><circle cx="17" cy="7" r="1"/></svg>',
  clock: '<svg class="icon icon-s" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></svg>',
  bulb: '<svg class="icon icon-s" viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/></svg>',
  rotate: '<svg class="icon icon-s" viewBox="0 0 24 24"><path d="M3 12c0-2.5 4-4.5 9-4.5s9 2 9 4.5-4 4.5-9 4.5"/><path d="M9 14l3 2.5L9 19"/></svg>',
  sound: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10H4Z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  vibrate: '<svg class="icon" viewBox="0 0 24 24"><rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4 9v6M20 9v6"/></svg>',
  sun: '<svg class="icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  phone: '<svg class="icon" viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  bean: '<svg viewBox="0 0 24 24"><g transform="rotate(30 12 12)"><ellipse cx="12" cy="12" rx="6.5" ry="9" fill="currentColor"/><path d="M11.2 3.5c2.6 3 2.6 14 0 17" stroke="rgba(0,0,0,.35)" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></svg>'
};

/* ───────── recipe math ───────── */
const STRENGTH = [{ k: 0.88, label: 'Milder' }, { k: 1, label: 'Balanced' }, { k: 1.12, label: 'Stronger' }];
const GRIND = ['', 'Extra fine', 'Fine', 'Medium-fine', 'Medium', 'Medium-coarse', 'Coarse'];
const KIND_LABEL = { v60: 'dripper', aeropress: 'press', french: 'press', chemex: 'pour-over', moka: 'stovetop', gaiwan: 'gaiwan', sencha: 'teapot', matcha: 'bowl' };
function recipe(m, c = cfg(m.id)) {
  const cups = c.cups, k = STRENGTH[c.strength].k;
  const water = Math.round(m.water * cups);
  const dose = Math.round(m.dose * cups * k * 10) / 10;
  let at = 0;
  const steps = m.steps.map(s => {
    const st = { ...s, start: at, end: at + s.dur };
    if (s.to) st.to = Math.round(s.to * cups);
    at += s.dur; return st;
  });
  return { m, cups, dose, water, steps, total: at };
}
const doseStr = d => (Number.isInteger(d) ? String(d) : d.toFixed(1));

/* ───────── feedback ───────── */
let actx;
function beep(freq = 880, dur = 0.16, delay = 0) {
  if (!settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime + delay;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* no sound */ }
}
const chime = () => { beep(988, .14); beep(1318, .22, .16); };
const buzz = p => { if (settings.haptics && navigator.vibrate) navigator.vibrate(p); };

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function sheet(html, onMount, { lightScrim = false } = {}) {
  const scrim = document.createElement('div'); scrim.className = lightScrim ? 'scrim is-light' : 'scrim';
  const el = document.createElement('div'); el.className = 'sheet glass'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="grabber"></div>${html}`;
  const prevFocus = document.activeElement;
  const close = () => { scrim.remove(); el.remove(); document.removeEventListener('keydown', onKey); prevFocus?.focus?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.append(scrim, el);
  onMount?.(el, close);
  el.querySelector('button, [href], input, textarea')?.focus();
  return close;
}
function placeThumb(seg) {
  const on = seg.querySelector('[aria-pressed="true"]'); const th = seg.querySelector('.seg-thumb');
  if (!on || !th) return;
  th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft - 4}px)`;
}

/* ───────── install ───────── */
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (location.hash === '#/settings') route(); });
addEventListener('appinstalled', () => { deferredPrompt = null; toast('Brew installed'); });

/* ───────── 3D stage ───────── */
let stage = null;
let stageMethod = null;
function stageShow(m, dir = 0) {
  if (!stage || stageMethod === m.id) return;
  stage.setMethod(m, dir); stageMethod = m.id;
}
// tell the 3D stage which part of the screen is free between two UI elements
let refit = null;
function fitBetween(getTop, getBottom) {
  refit = () => {
    const t = getTop(), b = getBottom();
    if (!t || !b) return;
    stage?.setFitArea({ top: t.getBoundingClientRect().bottom + 8, bottom: b.getBoundingClientRect().top - 8 });
  };
  requestAnimationFrame(refit);
}
addEventListener('resize', () => refit && requestAnimationFrame(refit));
const S = {
  mode: m => { stage?.setMode(m); document.body.classList.toggle('is-dim', m === 'dim'); },
  level: (v, i) => stage?.setLevel(v, i),
  pour: on => stage?.setPour(on),
  steam: on => stage?.setSteam(on)
};

/* ════════════════ VIEWS ════════════════ */
function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ───────── Home ───────── */
function renderHome() {
  const list = METHODS.filter(m => m.kind === ui.kind);
  let idx = clamp(ui.idx[ui.kind] || 0, 0, list.length - 1);

  view.innerHTML = `<section class="view home">
    <header class="home-top">
      <p class="greet">${greeting()}</p>
      <div class="seg glass" role="group" aria-label="Drink type" id="kindSeg">
        <span class="seg-thumb" aria-hidden="true"></span>
        <button type="button" data-kind="coffee" aria-pressed="${ui.kind === 'coffee'}">Coffee</button>
        <button type="button" data-kind="tea" aria-pressed="${ui.kind === 'tea'}">Tea</button>
      </div>
      <h1 class="display">What are we<br>brewing?</h1>
    </header>

    <div class="stage-ui">
      <button class="nav-arrow prev glass" id="prevBtn" aria-label="Previous method">${ICON.prev}</button>
      <button class="nav-arrow next glass" id="nextBtn" aria-label="Next method">${ICON.next}</button>
      <div class="drag-hint"><div class="dots" aria-hidden="true">${list.map(() => '<i></i>').join('')}</div>${ui.hintSeen ? '' : `<span id="hint" style="display:flex;gap:6px;align-items:center">${ICON.rotate}Drag to rotate</span>`}</div>
    </div>

    <div class="home-panel glass" id="panel" aria-live="polite"></div>
  </section>`;

  const seg = $('#kindSeg');
  placeThumb(seg);
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.kind === ui.kind) return;
    ui.kind = b.dataset.kind; saveUI(); buzz(8); renderHome();
  });

  fitBetween(() => $('.home-top'), () => $('#panel'));
  const dots = $$('.dots i');
  const show = (i, dir) => {
    idx = i; ui.idx[ui.kind] = i; saveUI();
    const m = list[i]; const r = recipe(m);
    stageShow(m, dir);
    S.level(0.55); S.steam(true);
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i === list.length - 1;
    $('#panel').innerHTML = `<div class="panel-swap">
      <div class="panel-head"><h2 class="display">${esc(m.name)}</h2><span>${i + 1} of ${list.length}, ${KIND_LABEL[m.id]}</span></div>
      <p>${esc(m.blurb)}</p>
      <div class="specs">
        <div class="spec is-bean"><b>${doseStr(r.dose)}</b><span>g ${m.kind === 'tea' ? 'tea' : 'coffee'}</span></div>
        <div class="spec is-water"><b>${r.water}</b><span>ml water</span></div>
        <div class="spec"><b>${m.temp}°</b><span>water</span></div>
        <div class="spec is-time"><b>${fmt(r.total)}</b><span>time</span></div>
      </div>
      <a class="btn btn-crema btn-block" href="#/m/${m.id}">Brew</a>
    </div>`;
  };
  const go = d => {
    const n = idx + d; if (n < 0 || n >= list.length) { buzz([10, 40, 10]); return; }
    buzz(8); show(n, d);
  };
  homeSwipe = d => { go(d); hideHint(); };
  $('#prevBtn').addEventListener('click', () => go(-1));
  $('#nextBtn').addEventListener('click', () => go(1));
  view.firstElementChild.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });

  // different drink type: swap without the slide-in
  const cur = stageMethod && byId[stageMethod];
  show(idx, cur && cur.kind === ui.kind ? Math.sign(idx - list.indexOf(cur)) : 0);
}
let homeSwipe = null;
function hideHint() { if (!ui.hintSeen) { ui.hintSeen = true; saveUI(); $('#hint')?.remove(); } }

function orb(m) {
  const L = LIQUIDS[m.liquid];
  return `<span class="orb" aria-hidden="true" style="background:radial-gradient(circle at 35% 30%, ${L.top}, ${L.a} 45%, ${L.b})"></span>`;
}
function beans(n, total = 5) {
  return `<span class="beans" aria-label="Rated ${n} of ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
}

/* ───────── Method ───────── */
function renderMethod(id) {
  const m = byId[id]; if (!m) return notFound();
  const c = cfg(id);
  stageShow(m, 0);
  S.steam(true);
  const maxCups = m.kind === 'tea' ? 3 : 4;
  const isTea = m.kind === 'tea';

  view.innerHTML = `<section class="view method">
    <div class="method-bar">
      <a class="icon-btn glass" href="#/" aria-label="Back">${ICON.back}</a>
      <span class="title">${esc(m.full)}</span>
      <span></span>
    </div>
    <div class="method-spacer"></div>
    <div class="sheet-body glass">
      <div class="grabber"></div>
      <div class="method-title"><h1 class="display">${esc(m.name)}</h1><p>${esc(m.blurb)}</p></div>
      <div class="control">
        <div class="control-label"><b>Servings</b><small id="perCup"></small></div>
        <div class="stepper">
          <button type="button" data-cups="-1" aria-label="Fewer servings">${ICON.minus}</button>
          <output aria-live="polite" id="cupsOut"></output>
          <button type="button" data-cups="1" aria-label="More servings">${ICON.plus}</button>
        </div>
      </div>
      <div class="control">
        <div class="control-label"><b>Strength</b><small>${isTea ? 'tea' : 'coffee'} dose</small></div>
        <div class="seg compact on-glass" role="group" aria-label="Strength" id="strSeg">
          <span class="seg-thumb" aria-hidden="true"></span>
          ${STRENGTH.map((s, i) => `<button type="button" data-s="${i}" aria-pressed="${c.strength === i}">${s.label}</button>`).join('')}
        </div>
      </div>
      <div class="params" id="params"></div>
      <div class="section-head"><h2 class="display">Steps</h2><span class="muted num" style="font-size:15px" id="totalT"></span></div>
      <ol class="steps" id="steps"></ol>
    </div>
    <div class="sticky-cta"><a class="btn btn-crema btn-block" href="#/brew/${m.id}">${ICON.play}Start brewing</a></div>
  </section>`;

  fitBetween(() => $('.method-bar'), () => $('.sheet-body'));
  const draw = () => {
    const r = recipe(m);
    S.level(0.25 + 0.17 * r.cups);
    $('#perCup').textContent = `${Math.round(r.water / r.cups)} ml each`;
    $('#cupsOut').textContent = r.cups;
    $('[data-cups="-1"]').disabled = r.cups <= 1;
    $('[data-cups="1"]').disabled = r.cups >= maxCups;
    $('#params').innerHTML = `
      <div class="param is-bean"><div class="param-top">${ICON.scale}${isTea ? 'Tea' : 'Coffee'}</div><div class="param-val">${doseStr(r.dose)}<small>g</small></div></div>
      <div class="param is-water"><div class="param-top">${ICON.water}Water</div><div class="param-val">${r.water}<small>ml</small></div></div>
      <div class="param"><div class="param-top">${ICON.temp}Temperature</div><div class="param-val">${m.temp}<small>°C</small></div></div>
      ${m.grind ? `<div class="param"><div class="param-top">${ICON.grind}Grind</div>
          <div><div class="grind" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(g => `<i class="${g <= m.grind ? 'on' : ''}" style="width:${3 + g * 1.6}px;height:${3 + g * 1.6}px"></i>`).join('')}</div>
          <div class="grind-note">${GRIND[m.grind]}</div></div></div>`
        : `<div class="param"><div class="param-top">${ICON.clock}Time</div><div class="param-val">${fmt(r.total)}</div></div>`}`;
    $('#totalT').textContent = `${fmt(r.total)} total`;
    $('#steps').innerHTML = r.steps.map((s, i) => `<li>
      <span class="step-dot">${i + 1}</span>
      <div><b>${esc(s.title)}</b><small>${s.to ? `<span class="pour-tag">${m.kind === 'coffee' ? 'Pour to ' + s.to + ' g' : s.to + ' ml water'}</span>` : ''}${esc(s.hint)}</small></div>
      <span class="step-time">${fmt(s.start)}</span>
    </li>`).join('');
  };
  draw();
  const seg = $('#strSeg'); placeThumb(seg);
  seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    c.strength = +b.dataset.s; buzz(8);
    $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b)); placeThumb(seg); draw();
  });
  $$('[data-cups]').forEach(b => b.addEventListener('click', () => { c.cups = clamp(c.cups + +b.dataset.cups, 1, maxCups); buzz(8); draw(); }));
}

/* ───────── Brew (timer) ───────── */
let brewCleanup = null;
function renderBrew(id) {
  const m = byId[id]; if (!m) return notFound();
  const r = recipe(m);
  const waterMode = m.kind === 'coffee';
  stageShow(m, 0);
  S.level(0, true); S.steam(false); S.pour(false);

  view.innerHTML = `<section class="brew" aria-label="Brewing: ${esc(m.name)}">
    <div class="brew-inner">
      <div class="brew-top">
        <button class="icon-btn glass" id="bClose" aria-label="Close timer">${ICON.close}</button>
        <span class="title">${esc(m.name)}, ${doseStr(r.dose)} g to ${r.water} ml</span>
        <button class="icon-btn glass" id="bSound" aria-label="Sound" aria-pressed="${settings.sound}">${ICON.sound}</button>
      </div>
      <div class="progress" aria-hidden="true">${r.steps.map(s => `<span style="flex:${s.dur}"><i></i></span>`).join('')}</div>
      <div class="brew-step">
        <div class="count" id="bCount"></div>
        <h1 class="display" id="bTitle"></h1>
        <p id="bHint"></p>
      </div>
      <div class="brew-mid"></div>
      <div>
        <div class="clock-big num" id="bClock" role="timer">0:00</div>
        <div class="clock-sub" id="bSub"></div>
        <div class="target glass" id="bTarget" hidden>${ICON.drop}<span id="bTargetText"></span></div>
        <div class="next" id="bNext"></div>
      </div>
      <div class="brew-controls">
        <button class="round glass" id="bReset" aria-label="Restart" disabled>${ICON.restart}</button>
        <button class="btn btn-crema" id="bMain">${ICON.play}<span>Start</span></button>
        <button class="round glass" id="bSkip" aria-label="Next step" disabled>${ICON.skip}</button>
      </div>
      <p class="sr-only" aria-live="assertive" id="bLive"></p>
    </div>
  </section>`;
  const el = view.firstElementChild;
  const bars = $$('.progress i', el);
  const q = s => $(s, el);
  const elClock = q('#bClock'), elSub = q('#bSub'), elTitle = q('#bTitle'), elHint = q('#bHint'), elCount = q('#bCount'),
    elNext = q('#bNext'), elTarget = q('#bTarget'), elTargetText = q('#bTargetText'), elMain = q('#bMain'),
    elReset = q('#bReset'), elSkip = q('#bSkip'), elLive = q('#bLive');

  fitBetween(() => q('.brew-step'), () => q('#bClock'));
  let state = 'idle';
  let t0 = 0, offset = 0, raf = 0, curStep = -1, lock = null, cdTimer = 0, alive = true;

  const elapsed = () => state === 'run' ? offset + (performance.now() - t0) / 1000 : offset;
  const stepAt = t => { const i = r.steps.findIndex(s => t < s.end); return i === -1 ? r.steps.length - 1 : i; };
  function poured(t) {
    let w = 0;
    for (const s of r.steps) {
      if (!s.to || t < s.start) continue;
      const p = clamp((t - s.start) / (s.pourFor || s.dur), 0, 1);
      w = w + (s.to - w) * p;
    }
    return w;
  }
  const level = t => waterMode ? poured(t) / r.water : clamp(t / r.total, 0, 1);
  const isPouring = t => { const s = r.steps[stepAt(t)]; return !!s.to && t - s.start < (s.pourFor || s.dur); };

  function showStep(i, announce) {
    const s = r.steps[i];
    elCount.textContent = `Step ${i + 1} of ${r.steps.length}`;
    elTitle.textContent = s.title; elHint.textContent = s.hint;
    if (s.to) { elTarget.hidden = false; elTargetText.innerHTML = waterMode ? `Pour to <span class="num">${s.to}</span> g` : `Add <span class="num">${s.to}</span> ml`; }
    else elTarget.hidden = true;
    const n = r.steps[i + 1];
    elNext.textContent = n ? `Next: ${n.title.toLowerCase()} at ${fmt(n.start)}` : 'Final step';
    if (announce) elLive.textContent = `${s.title}. ${s.hint}`;
  }
  function frame() {
    if (!alive) return;
    const t = Math.min(elapsed(), r.total);
    const i = stepAt(t);
    if (i !== curStep) {
      if (curStep !== -1 && state === 'run') { chime(); buzz([40, 60, 40]); }
      curStep = i; showStep(i, state === 'run');
    }
    const s = r.steps[i];
    elClock.textContent = fmt(Math.floor(t));
    elSub.textContent = state === 'idle' ? `${fmt(r.total)} total` : `${fmt(Math.ceil(s.end - t))} left in this step`;
    bars.forEach((b, j) => { const st = r.steps[j]; b.style.transform = `scaleX(${clamp((t - st.start) / st.dur, 0, 1)})`; });
    S.level(level(t));
    S.pour(state === 'run' && isPouring(t));
    S.steam(state !== 'idle' && level(t) > 0.05);
    if (state === 'run' && t >= r.total) return finish();
    if (state === 'run') raf = requestAnimationFrame(frame);
  }
  function setMain() {
    const map = { idle: [ICON.play, 'Start'], count: [ICON.pause, 'Cancel'], run: [ICON.pause, 'Pause'], pause: [ICON.play, 'Resume'], done: [ICON.play, 'Done'] };
    const [ic, tx] = map[state];
    elMain.innerHTML = `${ic}<span>${tx}</span>`;
    elMain.className = state === 'run' ? 'btn btn-light' : 'btn btn-crema';
    elReset.disabled = state === 'idle' || state === 'count';
    elSkip.disabled = !(state === 'run' || state === 'pause') || curStep >= r.steps.length - 1;
  }
  async function wake(on) {
    try {
      if (on && settings.awake && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen');
      if (!on && lock) { await lock.release(); lock = null; }
    } catch { /* not supported */ }
  }
  const onVis = () => { if (document.visibilityState === 'visible' && (state === 'run' || state === 'pause')) wake(true); };
  document.addEventListener('visibilitychange', onVis);

  function startCountdown() {
    state = 'count'; setMain();
    const cd = document.createElement('div'); cd.className = 'countdown'; cd.setAttribute('aria-live', 'assertive'); document.body.append(cd);
    let n = 3;
    const tick = () => {
      if (state !== 'count' || !alive) { cd.remove(); return; }
      if (n === 0) { cd.remove(); run(); return; }
      cd.innerHTML = `<span>${n}</span>`; beep(660, .1); buzz(15); n--; cdTimer = setTimeout(tick, 900);
    };
    tick();
  }
  function run() {
    state = 'run'; t0 = performance.now(); setMain(); wake(true);
    chime(); buzz([40, 60, 40]);
    elLive.textContent = `${r.steps[curStep].title}. ${r.steps[curStep].hint}`;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function pause() { offset = elapsed(); state = 'pause'; cancelAnimationFrame(raf); setMain(); frame(); }
  function reset() { cancelAnimationFrame(raf); clearTimeout(cdTimer); offset = 0; state = 'idle'; curStep = -1; setMain(); frame(); wake(false); }

  let lastTap = 0;
  elMain.addEventListener('click', () => {
    const now = performance.now(); if (now - lastTap < 450) return; lastTap = now; // guard against double taps
    if (state === 'idle') startCountdown();
    else if (state === 'count') { clearTimeout(cdTimer); state = 'idle'; $('.countdown')?.remove(); setMain(); }
    else if (state === 'run') pause();
    else if (state === 'pause') run();
  });
  elReset.addEventListener('click', reset);
  elSkip.addEventListener('click', () => {
    const n = r.steps[curStep + 1]; if (!n) return;
    offset = n.start; if (state === 'run') t0 = performance.now();
    cancelAnimationFrame(raf); frame(); if (state === 'pause') setMain();
  });
  const sndBtn = q('#bSound');
  sndBtn.style.opacity = settings.sound ? 1 : .45;
  sndBtn.addEventListener('click', () => {
    settings.sound = !settings.sound; saveSettings();
    sndBtn.setAttribute('aria-pressed', settings.sound); sndBtn.style.opacity = settings.sound ? 1 : .45;
    toast(settings.sound ? 'Sound on' : 'Sound off');
  });

  const leave = () => { location.hash = `#/m/${m.id}`; };
  q('#bClose').addEventListener('click', () => {
    if (state === 'run' || state === 'pause') {
      const wasRun = state === 'run'; if (wasRun) pause();
      sheet(`<h2 class="display">Stop brewing?</h2><p>The timer will stop and this brew won't be saved.</p>
        <div class="sheet-actions"><button class="btn btn-crema" data-a="stay">Keep brewing</button><button class="btn btn-danger" data-a="leave">Stop</button></div>`,
        (s, close) => {
          s.querySelector('[data-a=stay]').onclick = () => { close(); if (wasRun) run(); };
          s.querySelector('[data-a=leave]').onclick = () => { close(); leave(); };
        });
    } else leave();
  });

  function finish() {
    state = 'done'; offset = r.total; cancelAnimationFrame(raf); setMain(); wake(false);
    el.classList.add('is-done');
    S.pour(false); S.steam(true); S.level(1); S.mode('method'); // lift the full cup above the sheet
    beep(784, .16); beep(988, .16, .18); beep(1318, .32, .36); buzz([60, 80, 60, 80, 120]);
    elLive.textContent = 'Done. Rate your cup.';
    setTimeout(showDone, 700);
  }
  function showDone() {
    if (!alive) return;
    let rating = 0;
    const tea = m.kind === 'tea';
    const T = tea
      ? { '-2': 'Thin and weak: use more leaves or steep longer.', '-1': 'A bit weak: steep 10 seconds longer.', '0': 'Balanced. Write down what you did so you can repeat it.', '1': 'A bit astringent: steep 10 seconds shorter.', '2': 'Bitter: water 5° cooler and a shorter steep.' }
      : { '-2': 'Clearly sour: grind finer or use water 2–3° hotter.', '-1': 'Slightly sour: grind one step finer.', '0': 'Balanced. Write down what you did so you can repeat it.', '1': 'Slightly bitter: grind one step coarser.', '2': 'Clearly bitter: grind coarser and use water 2–3° cooler.' };
    const labels = tea
      ? { '-2': 'Weak', '-1': 'A bit weak', '0': 'Balanced', '1': 'A bit astringent', '2': 'Astringent' }
      : { '-2': 'Sour', '-1': 'A bit sour', '0': 'Balanced', '1': 'A bit bitter', '2': 'Bitter' };
    sheet(`<h2 class="display" id="doneT">Your cup is ready</h2>
      <p class="done-meta">${esc(m.name)}, ${doseStr(r.dose)} g to ${r.water} ml in ${fmt(r.total)}</p>
      <span class="field-label" id="rateL">How was it?</span>
      <div class="rating" role="radiogroup" aria-labelledby="rateL">
        ${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="false" aria-label="${n} of 5" data-r="${n}">${ICON.bean}</button>`).join('')}
      </div>
      <label class="field-label" for="bal">Taste balance</label>
      <div class="balance">
        <input type="range" id="bal" min="-2" max="2" step="1" value="0" aria-valuetext="Balanced">
        <div class="balance-legend"><span>${labels['-2']}</span><span>Balanced</span><span>${labels['2']}</span></div>
      </div>
      <div class="tip">${ICON.bulb}<span id="tipT">${T['0']}</span></div>
      <button type="button" class="add-note" id="addNote" aria-expanded="false">${ICON.plus}Add a note</button>
      <label class="field-label sr-only" for="noteF">Note</label>
      <textarea hidden class="note" id="noteF" maxlength="400" placeholder="${tea ? 'Tea, number of infusions, what to change next time' : 'Beans, roast, what to change next time'}"></textarea>
      <div class="sheet-actions">
        <button class="btn btn-crema" id="dSave">Save to journal</button>
        <button class="btn btn-glass" id="dSkip">Don't save</button>
      </div>`, (d, close) => {
      fitBetween(() => q('.progress'), () => d);
      d.addEventListener('animationend', () => refit?.(), { once: true }); // re-measure once the sheet has slid in
      const rb = $$('.rating button', d);
      rb.forEach(b => b.addEventListener('click', () => {
        rating = +b.dataset.r; buzz(10);
        rb.forEach(x => { x.classList.toggle('on', +x.dataset.r <= rating); x.setAttribute('aria-checked', +x.dataset.r === rating); });
      }));
      const bal = $('#bal', d);
      $('#addNote', d).addEventListener('click', e => {
        const ta = $('#noteF', d); ta.hidden = false; e.currentTarget.remove(); ta.focus(); requestAnimationFrame(() => refit?.());
      });
      bal.addEventListener('input', () => { $('#tipT', d).textContent = T[bal.value]; bal.setAttribute('aria-valuetext', labels[bal.value]); buzz(5); });
      $('#dSave', d).addEventListener('click', () => {
        journal.unshift({ id: Date.now().toString(36), methodId: m.id, date: Date.now(), dose: r.dose, water: r.water, time: r.total, rating, balance: +bal.value, note: $('#noteF', d).value.trim().slice(0, 400) });
        saveJournal(); close(); location.hash = '#/journal';
        setTimeout(() => toast('Saved to journal'), 250);
      });
      $('#dSkip', d).addEventListener('click', () => { close(); leave(); });
    }, { lightScrim: true }); // keep the finished cup visible above the sheet
  }

  setMain(); frame(); elMain.focus();
  brewCleanup = () => {
    alive = false; cancelAnimationFrame(raf); clearTimeout(cdTimer); wake(false);
    $('.countdown')?.remove(); S.pour(false);
    document.removeEventListener('visibilitychange', onVis);
  };
}

/* ───────── Journal ───────── */
function relDay(ts) {
  const d = new Date(ts); const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) });
}
const tasteTag = (b, kind) => (kind === 'tea'
  ? { '-2': 'Weak', '-1': 'A bit weak', '0': 'Balanced', '1': 'A bit astringent', '2': 'Astringent' }
  : { '-2': 'Sour', '-1': 'A bit sour', '0': 'Balanced', '1': 'A bit bitter', '2': 'Bitter' })[b];
const timeStr = ts => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

function renderJournal() {
  if (!journal.length) {
    view.innerHTML = `<section class="view">
      <header class="page-head"><h1 class="display">Journal</h1></header>
      <div class="empty" style="padding-top:18dvh">
        <h2 class="display">Nothing here yet</h2>
        <p>Rate a cup after brewing and it will show up here, so you can repeat the ones you loved.</p>
        <a class="btn btn-crema" href="#/">Brew your first cup</a>
      </div>
    </section>`;
    return;
  }
  const week = journal.filter(e => Date.now() - e.date < 7 * 864e5).length;
  const counts = {}; journal.forEach(e => { counts[e.methodId] = (counts[e.methodId] || 0) + 1; });
  const fav = byId[Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]];
  const rated = journal.filter(e => e.rating);
  const avg = rated.length ? (rated.reduce((a, e) => a + e.rating, 0) / rated.length).toFixed(1) : '—';
  const groups = [];
  journal.forEach(e => { const k = relDay(e.date); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, items: [] }); g.items.push(e); });

  view.innerHTML = `<section class="view">
    <header class="page-head"><h1 class="display">Journal</h1></header>
    <div class="summary">
      <div class="glass"><b>${week}</b><span>${plural(week, 'cup', 'cups')} this week</span></div>
      <div class="glass"><b>${avg}</b><span>average rating</span></div>
      <div class="glass"><b class="is-name">${esc(fav.name)}</b><span>most brewed</span></div>
    </div>
    ${groups.map(g => `<h2 class="day">${g.k}</h2>${g.items.map(e => {
      const m = byId[e.methodId]; if (!m) return '';
      return `<button class="entry glass" data-id="${e.id}" type="button">
        ${orb(m)}
        <div><b>${esc(m.name)}</b><small>${doseStr(e.dose)} g to ${e.water} ml, ${timeStr(e.date)}</small>
          ${e.note ? `<div class="note-line">${esc(e.note)}</div>` : ''}
          <span class="taste-tag">${tasteTag(e.balance, m.kind)}</span>
        </div>
        ${e.rating ? beans(e.rating) : '<span class="muted" style="font-size:12px">not rated</span>'}
      </button>`;
    }).join('')}`).join('')}
  </section>`;
  $$('.entry').forEach(b => b.addEventListener('click', () => openEntry(b.dataset.id)));
}
function openEntry(id) {
  const e = journal.find(x => x.id === id); if (!e) return;
  const m = byId[e.methodId];
  sheet(`<h2 class="display">${esc(m.name)}</h2>
    <p>${relDay(e.date)}, ${timeStr(e.date)}</p>
    <div class="entry-meta">${e.rating ? beans(e.rating) : '<span class="muted">Not rated</span>'}<span class="taste-tag">${tasteTag(e.balance, m.kind)}</span></div>
    <div class="kv">
      <div><b>${doseStr(e.dose)}</b><span>g ${m.kind === 'tea' ? 'tea' : 'coffee'}</span></div>
      <div><b>${e.water}</b><span>ml water</span></div>
      <div><b>${fmt(e.time)}</b><span>time</span></div>
    </div>
    ${e.note ? `<p style="color:var(--text)">${esc(e.note)}</p>` : ''}
    <div class="sheet-actions">
      <a class="btn btn-crema" href="#/m/${m.id}" data-a="again">Brew again</a>
      <button class="btn btn-danger" data-a="del">${ICON.trash}Delete entry</button>
    </div>`, (s, close) => {
    s.querySelector('[data-a=again]').onclick = () => close();
    const del = s.querySelector('[data-a=del]');
    del.onclick = () => {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.innerHTML = `${ICON.trash}Tap again to delete`; return; }
      journal = journal.filter(x => x.id !== id); saveJournal(); close(); renderJournal(); toast('Entry deleted');
    };
  });
}

/* ───────── Settings ───────── */
function renderSettings() {
  const sw = (k, title, sub, icon) => `<label class="row">${icon}<span class="row-text"><b>${title}</b><small>${sub}</small></span>
    <span class="switch"><input type="checkbox" data-k="${k}" ${settings[k] ? 'checked' : ''}><span></span></span></label>`;
  let installBlock;
  if (isStandalone()) installBlock = `<div class="row">${ICON.phone}<span class="row-text"><b>Brew is installed</b><small>You opened it from your home screen</small></span></div>`;
  else if (deferredPrompt) installBlock = `<button class="row" id="sInstall">${ICON.phone}<span class="row-text"><b>Install the app</b><small>Home screen icon, works offline</small></span></button>`;
  else if (isIOS()) installBlock = `<div class="row">${ICON.phone}<span class="row-text"><b>Add to Home Screen</b><small>In Safari:</small></span></div>
    <ol class="ios-steps"><li>Tap Share at the bottom of the screen</li><li>Choose Add to Home Screen</li><li>Tap Add</li></ol>`;
  else installBlock = `<div class="row">${ICON.phone}<span class="row-text"><b>Add to home screen</b><small>Open your browser menu and choose Install app or Add to Home screen.</small></span></div>`;

  view.innerHTML = `<section class="view">
    <header class="page-head"><h1 class="display">Settings</h1></header>
    <h2 class="group-title">While brewing</h2>
    <div class="group glass">
      ${sw('sound', 'Sound cues', 'On start and every new step', ICON.sound)}
      ${sw('haptics', 'Vibration', 'On phones that support it', ICON.vibrate)}
      ${sw('awake', 'Keep screen on', 'While the timer runs', ICON.sun)}
    </div>
    <h2 class="group-title">App</h2>
    <div class="group glass">${installBlock}</div>
    <h2 class="group-title">Data</h2>
    <div class="group glass">
      <button class="row" id="sClear" ${journal.length ? '' : 'disabled style="opacity:.5"'}>${ICON.trash}<span class="row-text"><b style="color:var(--danger)">Clear journal</b><small>${journal.length ? `${journal.length} ${plural(journal.length, 'entry', 'entries')} on this device` : 'Journal is empty'}</small></span></button>
    </div>
    <p class="about">Brew 2.0. All data stays on this device.</p>
  </section>`;

  $$('[data-k]').forEach(i => i.addEventListener('change', () => { settings[i.dataset.k] = i.checked; saveSettings(); buzz(8); }));
  $('#sInstall')?.addEventListener('click', async () => {
    deferredPrompt.prompt(); await deferredPrompt.userChoice.catch(() => null); deferredPrompt = null; renderSettings();
  });
  $('#sClear')?.addEventListener('click', () => sheet(`<h2 class="display">Clear the journal?</h2><p>All ${journal.length} ${plural(journal.length, 'entry', 'entries')} will be deleted. This can't be undone.</p>
    <div class="sheet-actions"><button class="btn btn-crema" data-a="no">Keep them</button><button class="btn btn-danger" data-a="yes">Delete all</button></div>`,
    (s, close) => {
      s.querySelector('[data-a=no]').onclick = close;
      s.querySelector('[data-a=yes]').onclick = () => { journal = []; saveJournal(); close(); renderSettings(); toast('Journal cleared'); };
    }));
}

function notFound() {
  view.innerHTML = `<section class="view"><div class="empty"><h2 class="display">Recipe not found</h2><p>This link may be out of date.</p><a class="btn btn-crema" href="#/">Back to brew methods</a></div></section>`;
}

/* ───────── router ───────── */
function route() {
  brewCleanup?.(); brewCleanup = null; homeSwipe = null; refit = null; stage?.setFitArea(null);
  $$('.scrim, .sheet').forEach(n => n.remove());
  const h = location.hash.replace(/^#/, '') || '/';
  const [, a, b] = h.split('/');
  let tab = null, mode = 'dim';
  if (!a) { mode = 'home'; S.mode(mode); renderHome(); tab = 'brew'; }
  else if (a === 'm') { mode = 'method'; S.mode(mode); renderMethod(b); }
  else if (a === 'brew') { mode = 'brew'; S.mode(mode); renderBrew(b); }
  else if (a === 'journal') { S.mode(mode); renderJournal(); tab = 'journal'; }
  else if (a === 'settings') { S.mode(mode); renderSettings(); tab = 'settings'; }
  else { S.mode(mode); notFound(); }
  tabbar.classList.toggle('hidden', !tab);
  $$('.tab').forEach(t => t.dataset.tab === tab ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ───────── boot ───────── */
const loaderEl = $('#loader');
const setLoad = p => loaderEl.style.setProperty('--p', p);
(async () => {
  requestAnimationFrame(() => setLoad(0.2));
  try {
    await Promise.race([document.fonts.load('700 100px Unbounded'), new Promise(r => setTimeout(r, 2500))]);
    setLoad(0.45);
    const { createStage } = await import('./scene.js');
    setLoad(0.7);
    stage = await createStage($('#stage'), { onSwipe: d => homeSwipe?.(d) });
  } catch (err) {
    console.warn('3D unavailable', err);
    $('#stage').remove();
  }
  route();
  setLoad(1);
  // let the cup fill up, then reveal the app
  setTimeout(() => { loaderEl.classList.add('gone'); loaderEl.setAttribute('aria-hidden', 'true'); }, 650);
})();

// skip the service worker on localhost so edits show up immediately
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
