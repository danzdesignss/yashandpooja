import { ART } from './data.js';

/* =========================================================
   Yash & Pooja — interactive invite (draft 1)
   Design canvas: 1350 × 2400 (the PSD). All positions below
   are in PSD pixels.
   ========================================================= */

const DW = 1350, DH = 2400;
const SRC = (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || (innerWidth < 768 && devicePixelRatio >= 2)) ? 'assets/art-m/' : 'assets/art/';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// iPhone / iPad: drop the full-page paper-texture blend layers, which cost a lot of memory in Safari
const LITE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (LITE) document.documentElement.classList.add('lite');
const E = {
  settle: 'cubic-bezier(.22,.61,.36,1)',
  soft: 'cubic-bezier(.33,1,.68,1)',
  inout: 'cubic-bezier(.42,0,.28,1)',
  easeIn: 'cubic-bezier(.42,0,1,1)',
  std: 'cubic-bezier(.4,0,.2,1)',
  out: 'cubic-bezier(.16,.8,.3,1)',
};
const MUSIC_SRC = 'assets/music.mp3'; // Leja (acoustic) — plays from the gate tap, loops; mute button top-left

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; };
const wait = ms => new Promise(r => setTimeout(r, REDUCED ? 0 : ms));
const rand = (a, b) => a + Math.random() * (b - a);

function anim(node, frames, opts) {
  const a = node.animate(frames, { fill: 'both', easing: E.settle, ...opts, duration: REDUCED ? 1 : opts.duration });
  return a;
}
const done = a => a.finished.catch(() => {});

/* ---------------- stage / fit ---------------- */
const device = $('.device'), canvas = $('.canvas'), voidImg = $('.void');
let SCALE = 1, OX = 0, OY = 0;
const ZOOM = LITE && CSS.supports('zoom', '0.5');
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const desktop = vw >= 768 && vw / vh > 0.75;
  let W, H;
  if (desktop) { H = Math.round(vh * 0.94); W = Math.round(H * 9 / 16); }
  else { W = vw; H = vh; }
  device.style.width = W + 'px'; device.style.height = H + 'px';
  device.classList.toggle('is-desktop', desktop);
  // cover, but never crop more than 80 PSD px per side; leftover height becomes a soft "void"
  let s = Math.max(W / DW, H / DH);
  const maxCrop = 80;
  if ((DW * s - W) / s > maxCrop * 2) s = W / (DW - maxCrop * 2);
  const cw = DW * s, ch = DH * s;
  const x = (W - cw) / 2;
  const y = ch >= H ? (H - ch) * 0.5 : (H - ch) * 0.55;
  device.classList.toggle('has-void', ch < H - 2);
  if (ZOOM) { canvas.style.zoom = s; canvas.style.transform = `translate(${x / s}px,${y / s}px)`; }
  else canvas.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  SCALE = s; OX = x; OY = y;
}
let lt; addEventListener('resize', () => { cancelAnimationFrame(lt); lt = requestAnimationFrame(layout); });
layout();

/* ---------------- backdrop ---------------- */
const bdImgs = [...document.querySelectorAll('.backdrop img')]; let bdi = 0;
function setBackdrop(key) {
  const src = `assets/bg/${key}.jpg`;
  voidImg.src = src;
  const next = bdImgs[bdi ^ 1];
  next.onload = () => { next.classList.add('on'); bdImgs[bdi].classList.remove('on'); bdi ^= 1; };
  next.src = src;
}

/* ---------------- layers ---------------- */
let EAGER = true;      // page 1 and the gate load at once; later pages load only when they are near
function makeLayer(d, parent) {
  const n = el('div', 'layer', parent);
  Object.assign(n.style, { left: d.x + 'px', top: d.y + 'px', width: d.w + 'px', height: d.h + 'px' });
  if (d.b === 'multiply') n.classList.add('mb-multiply');
  if (d.b === 'screen') n.classList.add('mb-screen');
  if (d.o) { n.style.opacity = d.o; n.dataset.o = d.o; }
  const img = el('img', '', n); img.alt = ''; img.decoding = 'async'; img.dataset.src = SRC + d.f; if (EAGER) img.src = img.dataset.src;
  n.dataset.id = d.id;
  return n;
}
function buildScene(key, { paper = true } = {}) {
  const sec = el('section', 'scene', canvas);
  sec.dataset.key = key;
  const inner = el('div', 'scene-inner', sec);
  const L = {};
  for (const d of ART[key]) { const n = makeLayer(d, inner); L[d.id] = n; if (d.t) n.classList.add('tx'); }
  const fx = el('div', 'fx', inner);
  if (paper) { const p = el('div', 'paper', sec); const i = el('img', '', p); i.dataset.src = SRC + ART.root[1].f; if (EAGER) i.src = i.dataset.src; i.alt = ''; }
  const sheet = el('div', 'sheet', sec);
  return { key, el: sec, inner, L, fx, sheet };
}

/* ---------------- ambient kit (sine loops, 12 steps) ---------------- */
function loop(node, { dur = 4000, phase = 0, frame }) {
  if (REDUCED) return null;
  const STEPS = 12, kf = [];
  for (let i = 0; i <= STEPS; i++) kf.push(frame(Math.sin((i / STEPS) * Math.PI * 2)));
  return node.animate(kf, { duration: dur, iterations: Infinity, delay: -phase * dur, easing: 'linear' });
}
const sway = (n, { deg = 1.4, dur = 5500, origin = '50% 100%', phase = 0 } = {}) => { n.style.transformOrigin = origin; return loop(n, { dur, phase, frame: s => ({ transform: `rotate(${(deg * s).toFixed(3)}deg)` }) }); };
const bob = (n, { px = 3, dur = 3600, phase = 0 } = {}) => loop(n, { dur, phase, frame: s => ({ transform: `translate3d(0,${(px * s).toFixed(2)}px,0)` }) });
const skewSway = (n, { deg = 1.5, dur = 6000, phase = 0 } = {}) => { n.style.transformOrigin = '50% 100%'; return loop(n, { dur, phase, frame: s => ({ transform: `skewX(${(deg * s).toFixed(3)}deg)` }) }); };
function sparkles(parent, { count = 12, box, size = [6, 12], dur = 3000, alpha = .9 }) {
  if (REDUCED) return;
  for (let i = 0; i < count; i++) {
    const s = el('i', 'spark', parent), z = rand(size[0], size[1]);
    Object.assign(s.style, { left: rand(box[0], box[2]) + 'px', top: rand(box[1], box[3]) + 'px', width: z + 'px', height: z + 'px', margin: `${-z / 2}px 0 0 ${-z / 2}px` });
    s.style.setProperty('--d', (dur * rand(.6, 1.4)) + 'ms');
    s.style.setProperty('--dl', (-rand(0, dur * 2)) + 'ms');
    s.style.setProperty('--a', alpha * rand(.6, 1));
  }
}

/* ---------------- text reveal ---------------- */
// kinds: block (rise + unblur), wipe (left→right ink, for names/script), line (draw from centre)
function armText(sc) { for (const n of sc.inner.querySelectorAll('.tx,.tx-line')) { n.classList.remove('is-shown', 'is-done'); n.getAnimations().forEach(a => a.cancel()); n._swash?.reset(); } }
function revealText(sc, seq, start = 0) {
  let t = start, end = 0;
  for (const [id, kind, gap = 110, durOverride] of seq) {
    const n = sc.L[id]; if (!n) continue;
    t += gap;
    const O = parseFloat(n.dataset.o || 1);
    if (REDUCED) { n.classList.add('is-shown'); n._swash?.show(); continue; }
    if (kind === 'block') {
      const dur = durOverride || 1400;
      anim(n, LITE ? [{ opacity: 0, transform: 'translate3d(0,18px,0)' }, { opacity: .55 * O, offset: .45 }, { opacity: O, transform: 'none' }] : [{ opacity: 0, transform: 'translate3d(0,18px,0) scale(.985)', filter: 'blur(7px)' }, { opacity: .55 * O, filter: 'blur(2px)', offset: .45 }, { opacity: O, transform: 'none', filter: 'blur(0px)' }], { duration: dur, delay: t, easing: 'cubic-bezier(.25,.55,.25,1)' });
      end = Math.max(end, t + dur);
    } else if (kind === 'wipe') {
      const dur = durOverride || 2100;
      n.classList.add('wipe');
      anim(n, LITE ? [{ opacity: 0, transform: 'translate3d(0,16px,0)' }, { opacity: 1, transform: 'none', offset: .7 }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translate3d(0,16px,0) scale(.97)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)', offset: .7 }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { duration: dur, delay: t, easing: 'cubic-bezier(.3,.5,.3,1)' });
      const m = anim(n, [{ webkitMaskPosition: '100% 0', maskPosition: '100% 0' }, { webkitMaskPosition: '0% 0', maskPosition: '0% 0' }], { duration: dur, delay: t, easing: 'cubic-bezier(.4,.15,.3,1)' });
      m.finished.then(() => n.classList.add('is-done')).catch(() => {});
      end = Math.max(end, t + dur);
    } else if (kind === 'swash') {
      anim(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: t, easing: 'linear' });
      end = Math.max(end, n._swash.play(t));
    } else if (kind === 'line') {
      const dur = durOverride || 1500;
      anim(n, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: O, transform: 'scaleX(1)' }], { duration: dur, delay: t, easing: E.inout });
      end = Math.max(end, t + dur);
    }
  }
  return REDUCED ? 0 : end;
}

/* ---------------- "and" swash: letters ink in, then the flourish grows from the d ---------------- */
const SWASH_D = 'M186 121 C188 100 183 78 172 58 C160 32 130 10 90 4 C50 -1 8 8 4 36 C2 62 40 76 80 79 C120 82 150 66 175 56 C205 46 240 38 272 39 C330 41 380 75 396 120 C410 170 380 215 330 232 C285 245 230 230 205 210 C195 200 186 190 181 180';
const SWASH_LEN = 1032;                         // length of SWASH_D in SVG units (measured)
// Drawn on a small canvas (cheap, smooth on phones): the letters ink in left→right, and the pen
// carries straight on up the d and round the flourish, as one movement with one easing.
function makeSwash(layer) {
  const img = layer.querySelector('img');
  const W = 402, H = 239, S = 2;
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
  Object.assign(cv.style, { width: '100%', height: '100%', display: 'block' });
  const mk = document.createElement('canvas'); mk.width = cv.width; mk.height = cv.height;
  const ctx = cv.getContext('2d'), m = mk.getContext('2d');
  const P = new Path2D(SWASH_D);
  const art = new Image(); art.src = img.src;
  let ready = false, last = [0, 0], token = 0;
  img.replaceWith(cv);
  const draw = (pl, ps) => {
    last = [pl, ps]; if (!ready) return;
    m.setTransform(S, 0, 0, S, 0, 0); m.clearRect(0, 0, W, H);
    if (pl > 0) {
      const x2 = -50 + pl * 294, g = m.createLinearGradient(x2 - 50, 0, x2, 0);
      g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
      m.fillStyle = g; m.fillRect(0, 116, 194, 58);
    }
    if (ps > 0) { m.lineWidth = 26; m.lineCap = 'round'; m.lineJoin = 'round'; m.strokeStyle = '#fff'; m.setLineDash([SWASH_LEN * ps, SWASH_LEN + 60]); m.stroke(P); }
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(mk, 0, 0); ctx.globalCompositeOperation = 'source-in'; ctx.drawImage(art, 0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'source-over';
  };
  (art.decode ? art.decode() : Promise.resolve()).catch(() => {}).then(() => { ready = true; draw(...last); });
  return {
    reset() { token++; draw(0, 0); },
    show() { token++; draw(1, 1); },
    play(delay = 0, total = 3900) {
      const my = ++token;
      const LW = 330, D = LW + SWASH_LEN;                     // letters weighted to write a touch slower
      const ease = t => t * t * (3 - 2 * t) * .35 + (.5 - Math.cos(Math.PI * t) / 2) * .65;  // soft start/end, steady middle
      setTimeout(() => {
        const t0 = performance.now();
        const step = now => {
          if (my !== token) return;
          const k = Math.min(1, (now - t0) / total), d = D * ease(k);
          draw(Math.min(1, d / LW), Math.max(0, (d - LW * .92) / SWASH_LEN));   // stroke begins as the d completes: no gap
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, delay);
      return delay + total;
    },
  };
}

/* ---------------- shine: a soft light sweep masked to a layer's own artwork ---------------- */
function addShine(layer) {
  const src = layer.querySelector('img').src;
  const sh = el('i', 'shine', layer);
  sh.style.webkitMaskImage = sh.style.maskImage = `url("${src}")`;
  return dur => REDUCED ? null : anim(sh, [{ backgroundPosition: '125% 0', opacity: 1 }, { backgroundPosition: '-25% 0', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.45,.05,.4,1)' });
}

/* ---------------- hints ---------------- */
const ui = $('.ui');
// the pulsing mark sits on the thing to tap; the label always sits bottom-centre, just above the dots
const chrome = $('.chrome');
function hint({ x, y, label, delay = 1200, night = false }) {
  const h = el('div', 'hint' + (night ? ' night' : ''), ui);
  h.style.left = x + 'px'; h.style.top = y + 'px';
  const m = el('div', 'hint-mark', h); el('i', '', m); el('i', '', m); el('b', '', m);
  const c = el('div', 'chip' + (night ? ' night' : ''), chrome); c.textContent = label;
  const t = setTimeout(() => { h.classList.add('is-on'); c.classList.add('is-on'); }, REDUCED ? 0 : delay);
  return {
    hide() { clearTimeout(t); h.classList.remove('is-on'); c.classList.remove('is-on'); setTimeout(() => { h.remove(); c.remove(); }, 500); },
  };
}
function hitArea(parent, [x, y, w, h], label, onTap) {
  const b = el('button', 'hit', parent);
  Object.assign(b.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  b.setAttribute('aria-label', label);
  b.addEventListener('click', e => {
    const r = device.getBoundingClientRect();
    const px = (e.clientX - r.left - OX) / SCALE, py = (e.clientY - r.top - OY) / SCALE;
    onTap(e.detail === 0 ? [x + w / 2, y + h / 2] : [px, py]);
  });
  return b;
}

/* ---------------- audio ---------------- */
const audio = (() => {
  // the track is loaded up front so it can start the instant the gates are tapped;
  // if the browser refuses the first play, the next tap anywhere starts it
  let a = null, on = false, wanted = false, muted = false;
  const btn = $('.rbtn.music');
  if (MUSIC_SRC) { a = new Audio(MUSIC_SRC); a.loop = true; a.preload = 'auto'; a.volume = 1; }
  function play() {
    if (!a || muted) return;
    wanted = true;
    const p = a.play();
    (p && p.then ? p : Promise.resolve()).then(() => { on = true; sync(); }).catch(() => { on = false; sync(); });
  }
  function start() { if (!a) return; btn.classList.add('is-on'); play(); }
  function sync() { btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Mute music' : 'Play music'); btn.innerHTML = on ? ICON.sound : ICON.mute; }
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (!a) return;
    if (on) { a.pause(); on = false; muted = true; sync(); }
    else { muted = false; play(); }
  });
  // a later tap retries if the first attempt was blocked
  addEventListener('pointerdown', e => { if (a && wanted && !on && !muted && !e.target.closest('.rbtn.music')) play(); }, true);
  document.addEventListener('visibilitychange', () => { if (!a) return; if (document.hidden) a.pause(); else if (on) a.play().catch(() => {}); });
  return { start };
})();

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5"/></svg>',
};

/* =========================================================
   SCENES
   ========================================================= */
const scenes = [];
let confLayer = null;   // set by the carnival page: confetti is drawn inside it, never over the wedding
// the tap prompt (dot + label) waits until the page's art and text have finished animating and are still
const hintDelay = sc => Math.max(300, (sc.textDoneAt || 0) - performance.now() + 250 - (sc.hintEarly || 0));
let cur = -1, unlocked = 0, busy = false;

/* ---------- Scene 1 · Yash & Pooja at the resort ---------- */
const DOOR = [676, 1695];               // centre of the hotel's open doorway (PSD px)
const DOOR_HIT = [540, 1560, 272, 260]; // generous tap area around it
const s1 = (() => {
  const sc = buildScene('page-1');
  sc.title = 'Yash & Pooja';
  const L = sc.L;
  const TEXT = [['person-name-yash', 'wipe', 0], ['basketball-video-game', 'swash', 700], ['pooja', 'wipe', 1000], ['line', 'line', 1700], ['january-30-31-2027', 'block', 600], ['resort-in-surat', 'block', 350]];
  L['basketball-video-game']._swash = makeSwash(L['basketball-video-game']);
  const shineYash = addShine(L['person-name-yash']), shinePooja = addShine(L['pooja']);
  let shineTimer = 0;
  const shineNames = () => { shineYash(1500); setTimeout(() => shinePooja(1500), 320); };
  let loops = [], hnt = null, hit = null, state = {};

  sc.enter = ({ fromGate } = {}) => {
    state = { done: false };
    armText(sc);
    sc.fx.innerHTML = '';
    hit?.remove();
    hit = hitArea(sc.inner, DOOR_HIT, 'Step inside the hotel', tap);
    sc.startAmbient();
    if (!fromGate) afterText(revealText(sc, TEXT, 250));
  };
  sc.revealFromGate = () => afterText(revealText(sc, TEXT, 0));
  // the scene is alive the moment it is on screen
  sc.startAmbient = () => {
    if (loops.length) return;
    loops = [
      sway(L['palm-left'], { deg: 2.6, dur: 5600, origin: '0% 0%' }),
      sway(L['palm-right'], { deg: -2.6, dur: 6300, origin: '100% 0%', phase: .3 }),
      sway(L['tree'], { deg: 2.2, dur: 6000, origin: '60% 100%', phase: .6 }),
    ].filter(Boolean);
  };
  function afterText(end) {
    setTimeout(() => {
      if (state.done || scenes[cur] !== sc) return;
      clearInterval(shineTimer); shineNames(); shineTimer = setInterval(shineNames, 6500);
      if (!hnt) hnt = hint({ x: DOOR[0], y: DOOR[1], label: 'Step inside', delay: 150 });
    }, end + 500);
  }

  async function tap() {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide(); clearInterval(shineTimer);
    await wait(150);
    complete(sc);
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); hnt = null; clearInterval(shineTimer); };

  // forward: a gentle push in towards the hotel while the names lift away, then a soft crossfade
  // onto the lawn, which settles in from a touch closer. No walking through the door.
  sc.forward = async (inc) => {
    const D = REDUCED ? 1 : 2800;
    const [dx, dy] = DOOR;
    sc.el.style.zIndex = 2; inc.el.style.zIndex = 1;
    const NAMES = ['person-name-yash', 'basketball-video-game', 'pooja', 'line', 'january-30-31-2027', 'resort-in-surat'];
    for (const id of NAMES) if (L[id]) anim(L[id], [{ translate: '0 0', opacity: 1 }, { translate: '0 -90px', opacity: 0 }], { duration: D * .4, easing: 'cubic-bezier(.4,0,.6,1)' });
    sc.inner.style.transformOrigin = `${dx}px ${dy}px`;
    anim(sc.inner, [{ transform: 'scale(1)' }, { transform: `scale(${LITE ? 1.25 : 1.45})` }], { duration: D, easing: 'cubic-bezier(.45,0,.35,1)' });
    const pass = { 'palm-left': [-120, -60], 'palm-right': [120, -60], 'tree': [-140, 40], 'base': [0, 120] };
    for (const [id, [tx, ty]] of Object.entries(pass)) if (L[id]) anim(L[id], [{ translate: '0 0' }, { translate: `${tx}px ${ty}px` }], { duration: D, easing: 'cubic-bezier(.45,0,.35,1)' });
    const a = anim(sc.el, [{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: D, easing: 'cubic-bezier(.45,0,.4,1)' });
    anim(inc.inner, [{ transform: 'scale(1.06)' }, { transform: 'scale(1.06)', offset: .5 }, { transform: 'scale(1)' }], { duration: D + 700, easing: 'cubic-bezier(.25,.6,.3,1)' });
    inc.startAmbient?.();
    inc.grow?.(D * .65, true);
    inc.startText?.(D * .85);
    await done(a);
    for (const id of [...Object.keys(pass), ...NAMES])
      L[id]?.getAnimations().forEach(x => x.effect.getKeyframes().some(f => 'translate' in f) && x.cancel());
  };
  return sc;
})();
scenes.push(s1);
EAGER = false;

function rippleAt(parent, x, y) {
  if (REDUCED) return;
  for (let i = 0; i < 4; i++) {
    const r = el('i', 'ripple', parent); r.style.left = x + 'px'; r.style.top = y + 'px';
    anim(r, [{ opacity: 0, transform: 'scaleY(.34) scale(.15)' }, { opacity: .9, offset: .12 }, { opacity: 0, transform: `scaleY(.34) scale(${2.6 + i * .7})` }], { duration: 2000 + i * 250, delay: i * 210, easing: 'cubic-bezier(.2,.6,.35,1)' });
  }
}
/* ---------- Scene 2 · Families on the lawn ---------- */
const s2 = (() => {
  const sc = buildScene('page-2');
  sc.title = 'Families';
  const L = sc.L;
  const TEXT = [
    ['hindu-religious-greeting-text', 'block', 0], ['family-celebration-event', 'block', 420], ['wedding-invitation', 'block', 420],
    ['yash-mundhra', 'wipe', 550], ['obituary-notice', 'block', 900], ['marriage-certificate', 'block', 260],
    ['cursive-text-on-white-background', 'wipe', 500, 1700],
    ['person-s-name', 'wipe', 650], ['death-certificate', 'block', 900], ['marriage-announcement-text', 'block', 260],
  ];
  const GRASS = ['grass-dark', 'grass-dark-2', 'grass-dark-3'];
  sc.depthY = { 'canopy': .18, 'grass-base': .04, 'property': .06, 'grass-riught': .08, 'grass-dark': .1, 'grass-dark-2': .1, 'grass-dark-3': .12 };
  sc.depth = { 'grass-base': .1, 'canopy': .12, 'property': .06, 'grass-riught': .22, 'grass-dark': .34, 'grass-dark-2': .3, 'grass-dark-3': .38 };
  let loops = [], hnt = null, hit = null, state = {}, textEnd = 0, textStarted = false;

  sc.enter = () => {
    state = { done: false }; sc.fx.innerHTML = '';
    hit?.remove();
    hit = hitArea(sc.inner, [0, 1960, 1350, 440], 'Tap the lawn to turn the page', tap);
    sc.startAmbient();
    if (!textStarted) sc.startText(200);
    setTimeout(() => { if (!state.done && scenes[cur] === sc) hnt = hint({ x: 675, y: 2130, label: 'Tap the lawn', delay: 150 }); }, hintDelay(Object.assign(sc, { hintEarly: 1600 })));
  };
  sc.startText = (delay) => { armText(sc); textStarted = true; textEnd = delay + revealText(sc, TEXT, delay); sc.textDoneAt = performance.now() + textEnd; };
  sc.startAmbient = () => {
    if (loops.length) return;
    loops = GRASS.map((id, i) => skewSway(L[id], { deg: 4, dur: 4200 + i * 700, phase: i * .3 }));
    // the canopy and its lanterns hang from the top edge and drift very slightly
    loops.push(loop(L['canopy'], { dur: 6400, frame: v => ({ transform: `translate3d(${(7 * v).toFixed(2)}px,0,0) rotate(${(1 * v).toFixed(3)}deg)` }) }));
    loops.push(skewSway(L['grass-riught'], { deg: 1.2, dur: 7000, phase: .5 }));
    L['canopy'].style.transformOrigin = '50% 0%';
    loops = loops.filter(Boolean);
  };
  // the garden grows in, like the vines in the reference film:
  // the canopy unrolls down from the top, lavender clumps sprout from the lawn, the hotel rises into place
  sc.grow = (delay = 0, quick = false) => {
    if (REDUCED) return;
    const c = L['canopy'];
    const mg = 'linear-gradient(180deg,#000 0,#000 42%,transparent 62%,transparent 100%)';
    Object.assign(c.style, { webkitMaskImage: mg, maskImage: mg, webkitMaskSize: '100% 260%', maskSize: '100% 260%', webkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat' });
    anim(c, [{ webkitMaskPosition: '0 100%', maskPosition: '0 100%', scale: '1.06', opacity: .3 }, { webkitMaskPosition: '0 0%', maskPosition: '0 0%', scale: '1', opacity: 1 }], { duration: quick ? 1300 : 1900, delay, easing: 'cubic-bezier(.3,.7,.3,1)' })
      .finished.then(() => { for (const k of ['webkitMaskImage', 'maskImage', 'webkitMaskSize', 'maskSize', 'webkitMaskRepeat', 'maskRepeat']) c.style[k] = ''; }).catch(() => {});
    GRASS.forEach((id, i) => {
      const n = L[id];
      anim(n, [{ scale: '.5 0', opacity: 0 }, { scale: '1.04 1.1', opacity: 1, offset: .6 }, { scale: '.99 .97', offset: .82 }, { scale: '1 1', opacity: 1 }], { duration: 1300, delay: delay + 450 + i * 220, easing: 'cubic-bezier(.3,.8,.4,1)' });
    });
    const b = L['property']; b.style.transformOrigin = '50% 100%';
    anim(b, [{ scale: '.965', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 1400, delay: delay + 150, easing: E.settle });
  };
  async function tap([x, y]) {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide();
    loops.forEach(a => a?.cancel()); loops = [];
    gust();
    await wait(900);
    complete(sc);
  }
  function gust() {
    if (REDUCED) return;
    // wave travels right → left: grass bends in turn by its x position
    const items = [...GRASS, 'grass-riught'].map(id => L[id]);
    items.forEach(n => {
      const r = parseFloat(n.style.left) + parseFloat(n.style.width) / 2;
      const lag = (1350 - r) / 1350 * 520;
      const big = n.dataset.id === 'grass-riught' ? .35 : 1;
      n.style.transformOrigin = '50% 100%';
      anim(n, [{ transform: 'skewX(0deg)' }, { transform: `skewX(${-7 * big}deg)`, offset: .32 }, { transform: `skewX(${2.4 * big}deg)`, offset: .62 }, { transform: `skewX(${-.8 * big}deg)`, offset: .82 }, { transform: 'skewX(0deg)' }], { duration: 1500, delay: lag, easing: 'cubic-bezier(.33,1,.68,1)' });
    });
    for (let i = 0; i < 16; i++) {
      const lf = el('i', i % 3 ? 'leaf' : 'petal p2', sc.fx);
      const y0 = rand(1500, 2300), y1 = y0 - rand(200, 520);
      lf.style.left = 0; lf.style.top = 0;
      anim(lf, [{ opacity: 0, transform: `translate3d(${1400 + rand(0, 200)}px,${y0}px,0) rotate(0deg)` }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: `translate3d(${-150 - rand(0, 200)}px,${y1}px,0) rotate(${rand(360, 900)}deg)` }], { duration: rand(1600, 2400), delay: rand(0, 600), easing: 'cubic-bezier(.3,.1,.5,1)' });
    }
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); textStarted = false; };

  // forward: the breeze carries the page away to the left; Mayra arrives underneath —
  // its marigold strings drop in and the maternal family walks in from the right
  sc.forward = async (inc) => {
    const D = REDUCED ? 1 : 1300;
    sc.el.style.zIndex = 2; inc.el.style.zIndex = 1;
    const a = anim(sc.el, [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: .85, transform: 'translate3d(-3%,0,0)', offset: .4 }, { opacity: 0, transform: 'translate3d(-9%,0,0)' }], { duration: D, easing: 'cubic-bezier(.55,0,.35,1)' });
    anim(inc.el, [{ opacity: 0 }, { opacity: 1, offset: .55 }, { opacity: 1 }], { duration: D, easing: E.std });
    anim(inc.inner, [{ transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: D + 800, easing: E.settle });
    inc.startAmbient?.();
    inc.arrive?.(D * .25);
    inc.startText?.(D * .7);
    await done(a);
    sc.el.getAnimations().forEach(x => x.cancel());
  };
  return sc;
})();
scenes.push(s2);

/* ---------- Scene 3 · Mayra ---------- */
const THALI = [830, 1552];                      // the kalash on the aunt's thali (PSD px)
const sMayra = (() => {
  const sc = buildScene('mayra');
  sc.title = 'Mayra';
  const L = sc.L;
  const TEXT = [['date-notification', 'block', 0], ['mayra', 'wipe', 550], ['afternoon-time-period', 'block', 1000], ['gray-gradient-corner', 'line', 380], ['conference-hall-venue', 'block', 380]];
  let loops = [], hnt = null, hit = null, state = {}, textEnd = 0, textStarted = false;

  sc.enter = () => {
    state = { done: false }; sc.fx.innerHTML = '';
    hit?.remove();
    hit = hitArea(sc.inner, [690, 1440, 280, 210], 'Perform the aarti', tap);
    sc.startAmbient();
    if (!textStarted) sc.startText(250);
    setTimeout(() => { if (!state.done && scenes[cur] === sc) hnt = hint({ x: THALI[0], y: THALI[1] - 10, label: 'Perform the aarti', delay: 150 }); }, hintDelay(sc));
  };
  sc.startText = (delay) => { armText(sc); textStarted = true; textEnd = delay + revealText(sc, TEXT, delay); sc.textDoneAt = performance.now() + textEnd; };
  sc.startAmbient = () => {
    if (loops.length) return;
    L['op-hanging-flowersv'].style.transformOrigin = '50% 0%';
    loops = [
      loop(L['op-hanging-flowersv'], { dur: 5200, frame: v => ({ transform: `skewX(${(1.4 * v).toFixed(3)}deg)` }) }),
      sway(L['watercolor-floral-painting'], { deg: 2.2, dur: 6200, origin: '100% 0%', phase: .2 }),
      sway(L['pink-aldy'], { deg: .7, dur: 6000, origin: '50% 100%', phase: .4 }),
      sway(L['right-gents'], { deg: -.6, dur: 7200, origin: '50% 100%', phase: .1 }),
      bob(L['couple-left'], { px: 3, dur: 4400, phase: .6 }),
    ].filter(Boolean);
  };
  // the arrival: marigold strings drop in from above, the maternal family walks in from the right
  sc.arrive = (delay = 0) => {
    if (REDUCED) return;
    anim(L['op-hanging-flowersv'], [{ translate: '0 -790px' }, { translate: '0 22px', offset: .62 }, { translate: '0 -8px', offset: .82 }, { translate: '0 0' }], { duration: 1600, delay, easing: 'cubic-bezier(.3,.6,.4,1)' });
    anim(L['watercolor-floral-painting'], [{ scale: '.55', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 1400, delay: delay + 350, easing: 'cubic-bezier(.3,.8,.35,1)' });
    L['watercolor-floral-painting'].style.transformOrigin = '100% 0%';
    [['pink-aldy', 0], ['right-gents', 160]].forEach(([id, lag]) => {
      anim(L[id], [{ translate: '240px 0', opacity: 0 }, { translate: '180px -12px', opacity: 1, offset: .25 }, { translate: '120px 0', offset: .5 }, { translate: '60px -12px', offset: .75 }, { translate: '0 0', opacity: 1 }], { duration: 1800, delay: delay + 250 + lag, easing: 'cubic-bezier(.35,.25,.4,1)' });
    });
    anim(L['couple-left'], [{ opacity: 0, scale: '.97' }, { opacity: 1, scale: '1' }], { duration: 1200, delay: delay + 100, easing: E.settle });
    L['couple-left'].style.transformOrigin = '50% 100%';
  };

  async function tap() {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide();
    aarti();
    await wait(2900);
    complete(sc);
  }
  // the aarti: a warm light circles the kalash twice; its glow washes over the couple
  function aarti() {
    if (REDUCED) return;
    const [cx, cy] = THALI, R = 78, RY = 36, D = 2600, N = 32;
    const halo = el('i', 'warm-halo', sc.fx); halo.style.left = cx + 'px'; halo.style.top = cy + 'px';
    anim(halo, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)', offset: .2 }, { opacity: .85, transform: 'scale(1.1)', offset: .8 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: D + 400, easing: 'ease-in-out' });
    [0, 70, 140].forEach((lag, j) => {
      const orb = el('i', 'aarti-orb' + (j ? ' trail' : ''), sc.fx);
      const kf = [];
      for (let i = 0; i <= N; i++) {
        const a = -Math.PI / 2 + (i / N) * Math.PI * 4;          // two full circles, clockwise from the top
        kf.push({ transform: `translate3d(${(cx + R * Math.cos(a)).toFixed(1)}px,${(cy + RY * Math.sin(a)).toFixed(1)}px,0) scale(${j ? 1 - j * .22 : 1})`, opacity: i === 0 || i === N ? 0 : (j ? .55 - j * .15 : 1) });
      }
      anim(orb, kf, { duration: D, delay: 200 + lag, easing: 'cubic-bezier(.45,.1,.4,1)' });
    });
    const glow = el('i', 'warm-glow', sc.fx); glow.style.left = '380px'; glow.style.top = '1640px';
    anim(glow, [{ opacity: 0 }, { opacity: .55, offset: .45 }, { opacity: .4, offset: .8 }, { opacity: 0 }], { duration: D + 1400, delay: 300, easing: 'ease-in-out' });
    L['pink-aldy'].style.transformOrigin = '50% 100%';
    anim(L['pink-aldy'], [{ rotate: '0deg' }, { rotate: '-1.4deg', offset: .35 }, { rotate: '-1deg', offset: .7 }, { rotate: '0deg' }], { duration: D + 300, easing: 'ease-in-out' });
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); textStarted = false; };
  // forward: the sun sets inside the arch — the sky goes gold, then rose, then night, and the room dims.
  // A moon rises where the sun went down. Mayra dissolves into the night and that same moon glides
  // down and grows until it sits exactly on the Sangeet's own moon, as the stage builds in around it.
  sc.forward = async (inc) => {
    const R = REDUCED ? 0 : 1, DUSK = 2600 * R, FADE = 1000 * R, D = DUSK + FADE || 1;
    sc.el.style.zIndex = 2; inc.el.style.zIndex = 1;
    inc.prepare?.();
    inc.hideForBuild?.(LITE ? ['setup', 'two-people-in-formal-attire'] : null);
    const ez = 'ease-in-out';
    for (const id of ['date-notification', 'mayra', 'afternoon-time-period', 'gray-gradient-corner', 'conference-hall-venue'])
      if (L[id]) anim(L[id], [{ opacity: parseFloat(L[id].dataset.o || 1) }, { opacity: 0 }], { duration: 900 * R || 1, easing: ez });
    // the arch's sky, masked to the arch opening
    const cr = ART.mayra.find(d => d.id === 'center-rectabgle');
    const sky = el('div', 'arch-sky');
    Object.assign(sky.style, { left: cr.x + 'px', top: cr.y + 'px', width: cr.w + 'px', height: cr.h + 'px', webkitMaskImage: `url("${SRC + cr.f}")`, maskImage: `url("${SRC + cr.f}")` });
    sc.inner.insertBefore(sky, L['base-deisgn']);
    const dusk = el('i', 'as-dusk', sky), night = el('i', 'as-night', sky);
    sparkles(night, { count: LITE ? 10 : 24, box: [60, 40, 930, 1000], size: [5, 10], dur: 2400, alpha: .95 });
    const sun = el('i', 'as-sun', sky);
    const SUN = [600, 420], SET = [600, 1180];          // arch-local px
    const MA = [495, 560], MA_R = 90;                    // where the moon rises to, in the arch
    Object.assign(sun.style, { left: SUN[0] + 'px', top: SUN[1] + 'px' });
    anim(dusk, [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: DUSK || 1, easing: ez });
    anim(night, [{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1, offset: .82 }, { opacity: 1 }], { duration: D, easing: ez });
    anim(sun, [{ transform: 'translate3d(0,0,0) scale(1)', filter: 'saturate(1)', opacity: 1 }, { transform: `translate3d(0,${(SET[1] - SUN[1]) * .55}px,0) scale(1.08)`, opacity: 1, offset: .45 }, { transform: `translate3d(0,${SET[1] - SUN[1]}px,0) scale(1.18)`, filter: 'saturate(1.4)', opacity: 0 }], { duration: DUSK * .8 || 1, easing: 'cubic-bezier(.45,0,.55,1)' });
    // the room cools and dims as the light goes
    const grade = el('i', 'mayra-grade', sc.inner);
    const warm = el('i', 'mayra-warm', sc.inner);
    if (LITE) warm.style.display = 'none';
    else anim(warm, [{ opacity: 0 }, { opacity: .5, offset: .3 }, { opacity: 0, offset: .65 }, { opacity: 0 }], { duration: D, easing: ez });
    anim(grade, [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: .55, offset: .72 }, { opacity: .55 }], { duration: D, easing: ez });
    // ONE moon, one unbroken journey: it fades in high in the arch as the sun goes down, already drifting,
    // and flows down — never stopping — growing until it sits on the Sangeet's own moon.
    // It travels above both pages while Mayra fades (so it never dims or doubles), then slips in
    // behind the Sangeet stage once Mayra has gone; both copies run the exact same motion.
    const M = [662, 1719], MR = 297;                     // the Sangeet artwork's moon (PSD px)
    const sx = cr.x + MA[0] - M[0], sy = cr.y + MA[1] - M[1], k = MA_R / MR;
    const APPEAR = DUSK * .5, END = DUSK + 1800 * R, TRIP = END - APPEAR || 1, GLIDE_AT = APPEAR, GLIDE = TRIP;
    const sstep = u => u * u * u * (u * (u * 6 - 15) + 10);          // smooth start and a soft landing
    const path = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, f = sstep(u);
      path.push({ offset: u, opacity: Math.min(1, u / .22), transform: `translate3d(${(sx * (1 - f)).toFixed(1)}px,${(sy * (1 - f)).toFixed(1)}px,0) scale(${(k + (1 - k) * f).toFixed(4)})` });
    }
    const moonStyle = { left: M[0] + 'px', top: M[1] + 'px', width: MR * 2 + 'px', height: MR * 2 + 'px', margin: `${-MR}px 0 0 ${-MR}px` };
    const travel = el('i', 'lunar travel-moon'); canvas.insertBefore(travel, rain); Object.assign(travel.style, moonStyle); travel.style.zIndex = 40;
    const moonB = el('i', 'lunar'); inc.inner.insertBefore(moonB, inc.L['setup']); Object.assign(moonB.style, moonStyle);
    moonB.style.visibility = 'hidden';
    for (const m of [travel, moonB]) anim(m, path, { duration: TRIP, delay: APPEAR, easing: 'linear' });
    // once Mayra has gone, Sangeet's copy (under the night shade) shows and ours melts into it — no brightness pop
    setTimeout(() => {
      moonB.style.visibility = '';
      travel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 * R || 1, easing: 'ease-in-out', fill: 'forwards' })
        .finished.then(() => travel.remove()).catch(() => travel.remove());
    }, D);
    // Mayra dissolves into the night
    const a = anim(sc.el, [{ opacity: 1 }, { opacity: 1, offset: DUSK / D }, { opacity: 0 }], { duration: D, easing: 'cubic-bezier(.45,0,.35,1)' });
    // the stage builds in around the moon; its own moon fades in exactly under ours, then ours lets go
    const end = inc.build?.(END - 1300 * R, { still: ['setup'], only: LITE ? ['setup', 'two-people-in-formal-attire'] : null }) || D;
    const fadeOut = anim(moonB, [{ opacity: 1 }, { opacity: 0 }], { duration: 900 * R || 1, delay: GLIDE_AT + GLIDE + 700 * R, easing: ez, fill: 'forwards', composite: 'replace' });
    fadeOut.finished.then(() => moonB.remove()).catch(() => moonB.remove());
    inc.startAmbient?.();
    inc.startText?.(DUSK + 400 * R);
    await done(a);
    sky.remove(); grade.remove(); warm.remove();
  };
  return sc;
})();
scenes.push(sMayra);

/* ---------- Scene 4 · Sangeet ---------- */
const BALLS = [[190, 205], [372, 255], [440, 228], [530, 280], [668, 190], [722, 178], [762, 330], [1100, 250], [1180, 355], [1240, 60], [252, 40], [90, 318], [430, 345]];
const sSangeet = (() => {
  const sc = buildScene('sangeet');
  sc.title = 'Sangeet'; sc.night = true;
  const L = sc.L;
  const TEXT = [['calendar-entry-for-january-30-2027', 'block', 0], ['music-event-program', 'wipe', 550], ['event-starting-at-6-30-pm', 'block', 1000], ['abstract-black-and-white-gradient', 'line', 380], ['outdoor-event-space', 'block', 380]];
  // night layer that dims the art (sits under the text)
  const dim = el('div', 'night-dim'); sc.inner.insertBefore(dim, L['music-event-program']);
  const beams = el('div', 'beams'); sc.inner.insertBefore(beams, dim);
  const bl = el('i', 'beam left', beams), br = el('i', 'beam right', beams);
  const moonGlow = el('i', 'moon-glow'); sc.inner.insertBefore(moonGlow, L['setup']);
  const CURTAIN = L['abstract-black-and-white-artwork'], BALLS_L = [L['silver-balls-on-green-branches'], L['silver-balls-on-green-branches-copy']];
  let loops = [], hnt = null, hit = null, state = {}, textEnd = 0, textStarted = false, lit = [];

  function setDark() {
    lit.forEach(a => a.cancel()); lit = [];
    dim.style.opacity = 1; CURTAIN.style.opacity = .18; BALLS_L.forEach(b => b.style.opacity = .5);
    moonGlow.style.opacity = 0; beams.style.opacity = 0;
    CURTAIN.classList.remove('lit-wipe');
  }
  sc.enter = () => {
    state = { done: false }; sc.fx.innerHTML = '';
    hit?.remove();
    hit = hitArea(sc.inner, [260, 1460, 830, 840], 'Turn on the lights', tap);
    sc.startAmbient();
    if (!textStarted) sc.startText(250);
    setTimeout(() => { if (!state.done && scenes[cur] === sc) hnt = hint({ x: 675, y: 1700, label: 'Turn on the lights', night: true, delay: 150 }); }, hintDelay(Object.assign(sc, { hintEarly: 1600 })));
  };
  sc.prepare = () => setDark();
  // build-in from an empty night sky: what comes in, in what order, and from where
  const BUILD = [
    { ids: ['abstract-black-and-white-artwork'], from: '0 -160px', at: 0, dur: 1500 },
    { ids: ['silver-balls-on-green-branches', 'silver-balls-on-green-branches-copy'], from: '0 -240px', at: 150, dur: 1600 },
    { ids: ['blue-feather-like-objects', 'floor', 'stairs', 'blue-carpet-with-candles', 'blue-pathway-with-flowers'], from: '0 40px', at: 450, dur: 1300 },
    { ids: ['setup'], from: '0 120px', at: 600, dur: 1600, moon: true },
    { ids: ['blue-flower-arrangements', 'blue-flower-arrangements-copy', 'grass', 'grass-2', 'grass-3', 'grass-4'], from: '0 60px', at: 900, dur: 1300 },
    { ids: ['candles', 'candles-2', 'cnadles', 'glass-candle-holder-with-flowers'], from: '0 30px', at: 1150, dur: 1200 },
    { ids: ['two-people-in-formal-attire'], from: '0 50px', at: 1500, dur: 1500 },
  ];
  sc.hideForBuild = (only = null) => { if (REDUCED) return; BUILD.forEach(g => g.ids.forEach(id => L[id] && (!only || only.includes(id)) && (L[id].style.visibility = 'hidden'))); moonGlow.style.visibility = 'hidden'; };
  sc.build = (delay = 0, { still = [], only = null } = {}) => {
    if (REDUCED) return 0;
    let end = 0;
    BUILD.forEach(g => g.ids.forEach((id, i) => {
      const n = L[id]; if (!n || (only && !only.includes(id))) return;
      const target = parseFloat(n.style.opacity || n.dataset.o || 1);
      const t = delay + g.at + i * 60;
      setTimeout(() => { n.style.visibility = ''; }, t);
      const from = still.includes(id) ? '0 0' : g.from;
      anim(n, [{ opacity: 0, translate: from }, { opacity: target, translate: '0 0' }], { duration: still.includes(id) ? g.dur + 600 : g.dur, delay: t, easing: still.includes(id) ? 'ease-in-out' : 'cubic-bezier(.22,.7,.3,1)' })
        .finished.then(() => n.getAnimations().forEach(x => x.effect.getKeyframes().some(f => 'translate' in f) && x.cancel())).catch(() => {});
      end = Math.max(end, t + g.dur);
    }));
    setTimeout(() => { moonGlow.style.visibility = ''; }, delay);
    return end;
  };
  sc.startText = (delay) => { armText(sc); textStarted = true; textEnd = delay + revealText(sc, TEXT, delay); sc.textDoneAt = performance.now() + textEnd; };
  sc.startAmbient = () => {
    if (loops.length) return;
    BALLS_L.forEach(b => b.style.transformOrigin = '50% 0%');
    loops = [
      loop(BALLS_L[0], { dur: 6400, frame: v => ({ transform: `skewX(${(1.2 * v).toFixed(3)}deg)` }) }),
      loop(BALLS_L[1], { dur: 7200, phase: .4, frame: v => ({ transform: `skewX(${(-1.2 * v).toFixed(3)}deg)` }) }),
      bob(L['two-people-in-formal-attire'], { px: 3, dur: 4200 }),
      sway(L['blue-flower-arrangements'], { deg: 1, dur: 6800, origin: '50% 100%' }),
      sway(L['blue-flower-arrangements-copy'], { deg: -1, dur: 7400, origin: '50% 100%', phase: .3 }),
    ].filter(Boolean);
  };
  async function tap() {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide();
    lightsOn();
    await wait(6000);
    complete(sc);
  }
  // the night switches on: string lights wipe on, disco balls glint, beams sweep, the moon glows
  function lightsOn() {
    if (REDUCED) { dim.style.opacity = 0; CURTAIN.style.opacity = 1; BALLS_L.forEach(b => b.style.opacity = 1); moonGlow.style.opacity = .8; return; }
    lit.push(anim(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 1600, delay: 200, easing: 'cubic-bezier(.4,0,.3,1)' }));
    CURTAIN.classList.add('lit-wipe');
    lit.push(anim(CURTAIN, [{ opacity: .18, webkitMaskPosition: '100% 0', maskPosition: '100% 0' }, { opacity: 1, webkitMaskPosition: '0% 0', maskPosition: '0% 0' }], { duration: 1800, easing: 'cubic-bezier(.4,.1,.3,1)' }));
    BALLS_L.forEach((b, i) => lit.push(anim(b, [{ opacity: .5, filter: 'brightness(1)' }, { opacity: 1, filter: 'brightness(1.5)', offset: .5 }, { opacity: 1, filter: 'brightness(1.1)' }], { duration: 1400, delay: 400 + i * 200, easing: 'ease-out' })));
    BALLS.forEach(([x, y], i) => {
      const g = el('i', 'glint-s', sc.fx); g.style.left = x + 'px'; g.style.top = y + 'px';
      g.style.setProperty('--d', (1800 + (i % 4) * 500) + 'ms'); g.style.setProperty('--dl', (600 + i * 90) + 'ms');
    });
    lit.push(anim(moonGlow, [{ opacity: 0, transform: 'scale(.85)' }, { opacity: .85, transform: 'scale(1)' }], { duration: 1800, delay: 500, easing: E.settle }));
    lit.push(anim(beams, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 700, easing: 'ease-out' }));
    lit.push(anim(bl, [{ rotate: '-28deg' }, { rotate: '6deg' }, { rotate: '-28deg' }], { duration: 5200, delay: 700, iterations: Infinity, easing: 'ease-in-out' }));
    lit.push(anim(br, [{ rotate: '28deg' }, { rotate: '-6deg' }, { rotate: '28deg' }], { duration: 5600, delay: 700, iterations: Infinity, easing: 'ease-in-out' }));
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); textStarted = false; };
  // forward: the night stage fades quickly away, and the carnival builds in from the top down
  sc.forward = async (inc) => {
    const R = REDUCED ? 0 : 1, OUT = 750 * R || 1;
    sc.el.style.zIndex = 2; inc.el.style.zIndex = 1;
    inc.prepare?.();
    for (const [id] of TEXT) if (L[id]) anim(L[id], [{ opacity: parseFloat(L[id].dataset.o || 1) }, { opacity: 0 }], { duration: 450 * R || 1, easing: 'ease-in' });
    const a = anim(sc.el, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.03)' }], { duration: OUT, easing: 'cubic-bezier(.4,0,.3,1)' });
    const end = inc.cascade?.(80 * R) || OUT;
    inc.startAmbient?.();
    inc.startText?.(Math.max(OUT, end - 700 * R));
    await done(a);
  };
  setDark();
  return sc;
})();
scenes.push(sSangeet);

/* ---------- Scene 5 · Carnival ---------- */
const CONFETTI_AT = [655, 1720];   // the prompt sits over the couple
const sCarnival = (() => {
  const sc = buildScene('carnival');
  sc.title = 'Carnival';
  const L = sc.L;
  confLayer = el('div', 'conf-layer', sc.el);   // confetti belongs to this page and leaves with it
  const TEXT = [['calendar-entry-january-31-2027', 'block', 0], ['carnival-celebration', 'wipe', 550], ['early-morning-schedule', 'block', 1000], ['abstract-grayscale-gradient-square', 'line', 380], ['outdoor-event-space-copy', 'block', 380]];
  sc.depthY = { 'abstract-geometric-pattern': .1, 'decorative-archway-with-leaves': .07, 'bush-left': -.05, 'bush-right': -.05, 'couple': -.03 };
  ['bush-left', 'bush-right', 'bush-small', 'bouquet', 'couple', 'right-sculptures'].forEach(id => L[id].style.transformOrigin = '50% 100%');
  let loops = [], hnt = null, hit = null, state = {}, textEnd = 0, textStarted = false;
  sc.enter = () => {
    state = { done: false };
    hit?.remove();
    hit = hitArea(sc.inner, [0, 900, 1350, 1500], 'Pop the confetti', tap);
    sc.startAmbient();
    if (!textStarted) sc.startText(250);
    setTimeout(() => { if (!state.done && scenes[cur] === sc) hnt = hint({ x: CONFETTI_AT[0], y: CONFETTI_AT[1], label: 'Pop the confetti', delay: 150 }); }, hintDelay(sc));
  };
  // build-in, top to bottom: the pink ground, the patterned band, the leafy arch, the floral archway,
  // then everything below in order of height on the page
  const CASCADE = [
    ['pink-gradient-rectangle', 0, 'none', 700],
    ['abstract-geometric-pattern', 120, '0 -140px', 900],
    ['decorative-archway-with-leaves', 280, '0 -110px', 1000],
    ['colorful-floral-archway', 420, '0 -50px', 1000],
    ['living-room-furniture-arrangement', 620, '0 -40px', 900],
    ['right-sculptures', 760, '0 -40px', 850],
    ['couple', 820, '0 -36px', 900],
    ['bouquet', 900, '0 -30px', 800],
    ['bush-left', 940, '0 -30px', 800],
    ['candlestick', 980, '0 -30px', 750],
    ['teal-vase', 1020, '0 -30px', 750],
    ['bush-right', 1040, '0 -30px', 800],
    ['bush-small', 1140, '0 -24px', 700],
    ['staircase-with-green-pattern', 1220, '0 -24px', 750],
  ];
  sc.cascade = (delay = 0) => {
    if (REDUCED) return 0;
    let end = 0;
    for (const [id, at, from, dur] of CASCADE) {
      const n = L[id]; if (!n) continue;
      const O = parseFloat(n.dataset.o || 1), t = delay + at;
      const kf = from === 'none' ? [{ opacity: 0 }, { opacity: O }] : [{ opacity: 0, translate: from }, { opacity: O, translate: '0 0' }];
      anim(n, kf, { duration: dur, delay: t, easing: 'cubic-bezier(.22,.7,.3,1)' })
        .finished.then(a => a.cancel()).catch(() => {});
      end = Math.max(end, t + dur);
    }
    return end;
  };
  sc.arrive = (delay = 0) => sc.cascade(delay);
  sc.startText = (delay) => { armText(sc); textStarted = true; textEnd = delay + revealText(sc, TEXT, delay); sc.textDoneAt = performance.now() + textEnd; };
  sc.startAmbient = () => {
    if (loops.length) return;
    loops = [
      sway(L['bush-left'], { deg: .8, dur: 5600, origin: '30% 100%' }),
      sway(L['bush-right'], { deg: -.8, dur: 6200, origin: '70% 100%', phase: .3 }),
      sway(L['bush-small'], { deg: 1.4, dur: 4800, origin: '50% 100%', phase: .6 }),
      sway(L['bouquet'], { deg: .8, dur: 5200, origin: '50% 100%', phase: .4 }),
      bob(L['couple'], { px: 3, dur: 4200 }),
    ].filter(Boolean);
  };
  async function tap([x, y] = CONFETTI_AT) {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide();
    // party poppers from both bottom corners, and a burst where the guest tapped
    confettiCannon(40, 2380, -64, 70, 0);
    confettiCannon(1310, 2380, -116, 70, 120);
    confettiBurst(x, y, 46);
    if (!REDUCED) anim(L['couple'], [{ translate: '0 0' }, { translate: '0 -16px', offset: .35 }, { translate: '0 0', offset: .7 }, { translate: '0 -8px', offset: .85 }, { translate: '0 0' }], { duration: 1000, delay: 150, easing: 'cubic-bezier(.3,.7,.4,1)' });
    await wait(1700);
    complete(sc);
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); textStarted = false; };
  // forward: a thick fall of confetti pours down from the top; under it the carnival gives way to the
  // wedding, which settles in while the last of the confetti drifts down over it
  sc.forward = async (inc) => {
    const D = REDUCED ? 1 : 2800;
    sc.el.style.zIndex = 2; inc.el.style.zIndex = 1;
    confettiCurtain(200, 900);
    for (const [id] of TEXT) if (L[id]) anim(L[id], [{ opacity: parseFloat(L[id].dataset.o || 1) }, { opacity: 0 }], { duration: 700, easing: 'ease-in-out' });
    const a = anim(sc.el, [{ opacity: 1 }, { opacity: 1, offset: .38 }, { opacity: 0, offset: .72 }, { opacity: 0 }], { duration: D, easing: 'cubic-bezier(.45,0,.35,1)' });
    const settle = anim(inc.inner, [{ transform: 'scale(1.05)' }, { transform: 'scale(1.05)', offset: .35 }, { transform: 'none' }], { duration: D + 600, easing: 'cubic-bezier(.25,.6,.3,1)' });
    inc.startAmbient?.();
    inc.startText?.(D * .7);
    // the confetti is gone before the wedding is fully in view
    setTimeout(clearConfetti, REDUCED ? 0 : D * .58);
    await done(a);
    done(settle).then(() => settle.cancel());
  };
  sc.leave = (orig => () => { orig(); clearConfetti(); })(sc.leave);
  return sc;
})();
scenes.push(sCarnival);

/* ---------- Scene 6 · Wedding ---------- */
// a shower of rose and marigold petals, falling over everything (lives above the scenes, so it carries into the next page)
const rain = el('div', 'rain'); canvas.insertBefore(rain, ui);
const PETAL_KINDS = ['petal rd', 'petal wh', 'petal rd2', 'petal wh', 'petal rd', 'petal wh2'];
function petalShower({ count = 150, spread = 2600 } = {}) {
  if (REDUCED) return;
  if (LITE) count = Math.min(count, 150);
  for (let i = 0; i < count; i++) {
    const p = el('i', PETAL_KINDS[i % PETAL_KINDS.length] + ' real s' + ((Math.random() * 3) | 0), rain);
    // uneven sizes: mostly small, a few larger ones
    const w = 9 + Math.pow(Math.random(), 1.8) * 26, h = w * rand(.72, 1.08);
    Object.assign(p.style, { width: w.toFixed(1) + 'px', height: h.toFixed(1) + 'px', margin: `${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px` });
    const z = rand(.85, 1.25), x0 = rand(-60, 1410), drift = rand(-240, 240), y0 = rand(-260, -60), y1 = rand(2480, 2620);
    const spin = rand(240, 760) * (Math.random() < .5 ? -1 : 1), wob = rand(40, 90), ph = rand(0, Math.PI * 2), flips = rand(1.5, 3.5);
    p.style.left = 0; p.style.top = 0;
    const N = 10, kf = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const x = x0 + drift * t + Math.sin(ph + t * Math.PI * 3) * wob, y = y0 + (y1 - y0) * t;
      const tilt = (ph + t * Math.PI * flips) * 57.3;
      kf.push({ transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(spin * t).toFixed(1)}deg) ` + (LITE ? `scale(${(z * (.35 + .65 * Math.abs(Math.cos(tilt / 57.3 * .6)))).toFixed(2)},${(z * (.3 + .7 * Math.abs(Math.cos(tilt / 57.3)))).toFixed(2)})` : `rotateX(${(tilt % 360).toFixed(0)}deg) rotateY(${((tilt * .6) % 360).toFixed(0)}deg) scale(${z.toFixed(2)})`), opacity: t < .04 ? t / .04 : t > .92 ? (1 - t) / .08 : 1, offset: t });
    }
    const delay = Math.pow(Math.random(), 1.5) * spread;
    p.animate(kf, { duration: rand(3600, 5600), delay, easing: 'linear', fill: 'both' }).finished.then(() => p.remove()).catch(() => p.remove());
  }
}

// confetti: pieces in the carnival colours, thrown or poured into the layer above the scenes
const CONF_COLS = ['#de4f89', '#2fa894', '#f5c242', '#7ec8e3', '#f28c5b', '#fff3e6', '#b57edc'];
const CONF_SHAPES = ['conf', 'conf sq', 'conf strip', 'conf'];
function confettiPiece(points, dur, delay) {
  const p = el('i', CONF_SHAPES[(Math.random() * CONF_SHAPES.length) | 0], confLayer || rain);
  p.style.setProperty('--c', CONF_COLS[(Math.random() * CONF_COLS.length) | 0]);
  p.style.left = 0; p.style.top = 0;
  const spin = rand(360, 1080) * (Math.random() < .5 ? -1 : 1), ph = rand(0, 6.28), flips = rand(3, 7), z = rand(.8, 1.4);
  const kf = points.map(([x, y], i) => {
    const t = i / (points.length - 1);
    return { transform: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(spin * t).toFixed(0)}deg) scale(${z.toFixed(2)},${(z * (.25 + .75 * Math.abs(Math.cos(ph + t * flips * Math.PI)))).toFixed(2)})`, opacity: t < .04 ? t / .04 : t > .88 ? (1 - t) / .12 : 1, offset: t };
  });
  p.animate(kf, { duration: dur, delay, easing: 'linear', fill: 'both' }).finished.then(() => p.remove()).catch(() => p.remove());
}
// thrown pieces: a fast launch slowed by air, then a fluttering fall
function flight(x0, y0, vx, vy, T, N = 14) {
  const k = 2.2, g = 1500, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * T, e = (1 - Math.exp(-k * t)) / k;
    pts.push([x0 + vx * e + Math.sin(t * 5 + vx) * 30 * (t / T), y0 + (vy - g / k) * e + (g / k) * t]);
  }
  return pts;
}
function confettiCannon(x0, y0, dirDeg, n, delay = 0) {
  if (REDUCED) return;
  if (LITE) n = Math.round(n * .45);
  for (let i = 0; i < n; i++) {
    const a = (dirDeg + rand(-20, 20)) * Math.PI / 180, v = rand(2600, 4600), T = rand(2.6, 3.8);
    confettiPiece(flight(x0, y0, Math.cos(a) * v, Math.sin(a) * v, T), T * 1000, delay + rand(0, 160));
  }
}
function confettiBurst(x0, y0, n) {
  if (REDUCED) return;
  if (LITE) n = Math.round(n * .45);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-.2, .2), v = rand(900, 2200), T = rand(2.2, 3.2);
    confettiPiece(flight(x0, y0, Math.cos(a) * v, Math.sin(a) * v - 700, T), T * 1000, rand(0, 80));
  }
}
function clearConfetti() {
  for (const c of document.querySelectorAll('.conf')) {
    c.getAnimations().forEach(a => a.pause());
    c.animate([{ opacity: getComputedStyle(c).opacity }, { opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'forwards' }).finished.then(() => c.remove()).catch(() => c.remove());
  }
}
function confettiCurtain(n, spread) {
  if (REDUCED) return;
  if (LITE) n = Math.round(n * .45);
  for (let i = 0; i < n; i++) {
    const x0 = rand(-60, 1410), y0 = rand(-300, -40), drift = rand(-200, 200), T = rand(2.4, 3.6), N = 10, w = rand(30, 80), ph = rand(0, 6.28);
    const pts = [];
    for (let k = 0; k <= N; k++) { const t = k / N; pts.push([x0 + drift * t + Math.sin(ph + t * 9) * w, y0 + (2600 - y0) * t]); }
    confettiPiece(pts, T * 1000, Math.pow(Math.random(), 1.3) * spread);
  }
}

const sWedding = (() => {
  const sc = buildScene('wedding');
  sc.title = 'Wedding';
  const L = sc.L;
  const TEXT = [['calendar-entry-january-31-2027-copy', 'block', 0], ['wedding-invitation', 'wipe', 550], ['event-starting-at-six-o-clock', 'block', 1000], ['gray-gradient-corner-copy', 'line', 380], ['venue-kesar-bagh', 'block', 380]];
  L['top-flowers'].style.transformOrigin = '50% 0%';
  L['couple'].style.transformOrigin = '50% 100%';
  let loops = [], hnt = null, hit = null, state = {}, textEnd = 0, textStarted = false;

  sc.enter = () => {
    state = { done: false }; sc.fx.innerHTML = '';
    hit?.remove();
    hit = hitArea(sc.inner, [0, 1000, 1350, 1400], 'Shower the blessings', tap);
    sc.startAmbient();
    if (!textStarted) sc.startText(250);
    setTimeout(() => { if (!state.done && scenes[cur] === sc) hnt = hint({ x: 675, y: 1900, label: 'Shower the blessings', delay: 150 }); }, hintDelay(sc));
  };
  sc.startText = (delay) => { armText(sc); textStarted = true; textEnd = delay + revealText(sc, TEXT, delay); sc.textDoneAt = performance.now() + textEnd; };
  sc.startAmbient = () => {
    if (loops.length) return;
    loops = [
      loop(L['top-flowers'], { dur: 6000, frame: v => ({ transform: `skewX(${(.9 * v).toFixed(3)}deg)` }) }),
      bob(L['couple'], { px: 3, dur: 4400 }),
    ].filter(Boolean);
  };
  async function tap() {
    if (state.done) return; state.done = true;
    hit.disabled = true; hnt?.hide();
    petalShower({ count: 420, spread: 3200 });
    // the garlands stir as the petals let go
    if (!REDUCED) anim(L['top-flowers'].querySelector('img'), [{ transform: 'translateY(0)' }, { transform: 'translateY(10px)', offset: .3 }, { transform: 'translateY(-4px)', offset: .65 }, { transform: 'translateY(0)' }], { duration: 1600, easing: 'ease-in-out', fill: 'none' });
    await wait(4200);
    complete(sc);
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); textStarted = false; };
  // forward: the closing page is revealed from the top down by a soft, feathered edge,
  // while the wedding drifts gently downward beneath it; the petals keep falling through
  sc.forward = async (inc) => {
    const D = REDUCED ? 1 : 3000, ease = 'cubic-bezier(.55,0,.25,1)';
    sc.el.style.zIndex = 1; inc.el.style.zIndex = 2;
    for (const [id] of TEXT) if (L[id]) anim(L[id], [{ opacity: parseFloat(L[id].dataset.o || 1) }, { opacity: 0 }], { duration: 900, easing: 'ease-in' });
    inc.prepare?.();
    inc.startAmbient?.();
    inc.arrive?.(400, { soft: true });
    inc.el.classList.add('wipe-down');
    const m = anim(inc.el, [{ webkitMaskPosition: '0 100%', maskPosition: '0 100%' }, { webkitMaskPosition: '0 0%', maskPosition: '0 0%' }], { duration: D, easing: ease });
    const drift = anim(inc.inner, [{ transform: 'translate3d(0,-90px,0)' }, { transform: 'none' }], { duration: D + 400, easing: 'cubic-bezier(.3,.6,.3,1)' });
    anim(sc.inner, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translate3d(0,110px,0)', filter: 'brightness(.94)' }], { duration: D, easing: ease });
    await done(m);
    inc.el.classList.remove('wipe-down');
    m.cancel(); done(drift).then(() => drift.cancel());
  };
  return sc;
})();
scenes.push(sWedding);

/* ---------- Scene 8 · Sharing our love (closing page) ---------- */
// lanterns hanging from the tree canopy (PSD px, centre of each lantern's light)
const LP_LANTERNS = [[225, 150, 1], [489, 185, .9], [763, 180, .85], [1011, 205, .95], [1235, 330, 1.15]];
const LP_LAWN = ['watercolor-landscape-painting', 'bright-outdoor-scene', 'small-blurry-building-image', 'watercolor-painting-of-flowers', 'purple-flowers-in-grass', 'purple-flowers-in-grass-copy', 'purple-flowers-in-grass-copy-2', 'purple-flowers-in-grass-copy-3'];
const LP_LAVENDER = ['purple-flowers-in-grass', 'purple-flowers-in-grass-copy', 'purple-flowers-in-grass-copy-2', 'purple-flowers-in-grass-copy-3', 'watercolor-painting-of-flowers'];
const sLast = (() => {
  const sc = buildScene('last-page');
  sc.title = 'Sharing our love';
  const L = sc.L;
  const CANOPY = L['decorative-objects-hanging-from-tree'];
  const canopyImg = CANOPY.querySelector('img');
  CANOPY.style.transformOrigin = '50% 0%'; canopyImg.style.transformOrigin = '50% 0%';
  // warm wash under the canopy + one glow per lantern (behind the canopy art so the lanterns read as lit from within)
  const wash = el('i', 'lp-wash'); sc.inner.insertBefore(wash, CANOPY);
  const glows = LP_LANTERNS.map(([x, y, s]) => {
    const g = el('i', 'lp-glow'); sc.inner.insertBefore(g, CANOPY);
    Object.assign(g.style, { left: x + 'px', top: y + 'px', width: 300 * s + 'px', height: 300 * s + 'px', margin: `${-150 * s}px 0 0 ${-150 * s}px` });
    return g;
  });
  // a second, brighter core over the canopy (screen) so each lantern itself warms up
  const cores = LP_LANTERNS.map(([x, y, s]) => {
    const g = el('i', 'lp-core', sc.inner);
    Object.assign(g.style, { left: x + 'px', top: y + 'px', width: 150 * s + 'px', height: 150 * s + 'px', margin: `${-75 * s}px 0 0 ${-75 * s}px` });
    sc.inner.insertBefore(g, L['love-sharing-message']);
    return g;
  });
  L['family-names-and-names'].classList.add('roll');
  // replay pill, between the credit and the resort
  const replay = el('button', 'lp-replay', sc.inner);
  replay.innerHTML = `${ICON.replay}<span>Watch again</span>`;
  replay.setAttribute('aria-label', 'Watch the invitation again');
  replay.addEventListener('click', () => { sessionStorage.removeItem('yp-unlocked'); location.reload(); });
  for (const id of LP_LAVENDER) L[id].style.transformOrigin = '50% 100%';
  // the designer credit opens her Instagram
  const credit = el('a', 'lp-link', sc.inner);
  Object.assign(credit, { href: 'https://www.instagram.com/theaalsicreator_/', target: '_blank', rel: 'noopener' });
  credit.setAttribute('aria-label', 'Design by Darshna on Instagram');

  let loops = [], flick = [], hnt = null, hit = null, state = {}, arrived = false, petalTimer = 0, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, REDUCED ? 0 : ms));

  function reset() {
    armText(sc);
    flick.forEach(a => a?.cancel()); flick = [];
    [wash, ...glows, ...cores].forEach(n => { n.getAnimations().forEach(a => a.cancel()); n.style.opacity = 0; });
    replay.getAnimations().forEach(a => a.cancel()); replay.style.opacity = 0; replay.style.pointerEvents = 'none';
    credit.getAnimations().forEach(a => a.cancel()); credit.style.opacity = 0; credit.style.pointerEvents = 'none';
    clearInterval(petalTimer); timers.forEach(clearTimeout); timers = [];
  }
  sc.prepare = () => { reset(); arrived = false; };
  // arrival: the lawn and the resort rise up from below, the canopy with its lanterns swings down from the top
  sc.arrive = (delay = 0, { soft = false } = {}) => {
    if (arrived) return 0; arrived = true;
    if (REDUCED) return 0;
    if (soft) {
      anim(canopyImg, [{ transform: 'skewX(0deg)' }, { transform: 'skewX(1.6deg)', offset: .3 }, { transform: 'skewX(-1deg)', offset: .6 }, { transform: 'skewX(.4deg)', offset: .82 }, { transform: 'skewX(0deg)' }], { duration: 3400, delay, easing: 'ease-in-out', fill: 'none' });
      return delay + 3400;
    }
    LP_LAWN.forEach((id, i) => L[id] && anim(L[id], [{ opacity: 0, translate: `0 ${260 + i * 18}px` }, { opacity: 1, translate: '0 0' }], { duration: 1800, delay: delay + 100 + i * 60, easing: 'cubic-bezier(.22,.7,.3,1)' }));
    anim(CANOPY, [{ translate: '0 -560px' }, { translate: '0 22px', offset: .68 }, { translate: '0 -7px', offset: .85 }, { translate: '0 0' }], { duration: 2100, delay: delay + 350, easing: 'cubic-bezier(.3,.55,.35,1)' });
    // the lanterns keep swinging a moment after they land
    anim(canopyImg, [{ transform: 'skewX(0deg)' }, { transform: 'skewX(0deg)', offset: .45 }, { transform: 'skewX(2.2deg)', offset: .62 }, { transform: 'skewX(-1.4deg)', offset: .78 }, { transform: 'skewX(.6deg)', offset: .9 }, { transform: 'skewX(0deg)' }], { duration: 3400, delay: delay + 350, easing: 'ease-in-out', fill: 'none' });
    return delay + 2500;
  };
  sc.enter = () => {
    reset();
    state = { done: false }; sc.fx.innerHTML = '';
    sc.startAmbient();
    if (!arrived) sc.arrive(0);
    // nothing to tap here: the lanterns light, the petals fall and the names unroll by themselves
    later(() => { if (scenes[cur] === sc && !state.done) { state.done = true; lightUp(); } }, 900);
  };
  sc.startAmbient = () => {
    if (loops.length) return;
    loops = [
      loop(CANOPY, { dur: 6400, frame: v => ({ transform: `skewX(${(.7 * v).toFixed(3)}deg)` }) }),
      ...LP_LAVENDER.map((id, i) => skewSway(L[id], { deg: 2.4, dur: 4200 + i * 500, phase: i * .23 })),
    ].filter(Boolean);
  };

  function lightUp() {
    if (REDUCED) {
      revealText(sc, [['love-sharing-message', 'block', 0], ['family-names-and-names', 'block', 0], ['text-message-notification', 'block', 0], ['social-media-handle', 'block', 0]]);
      L['family-names-and-names'].classList.add('is-done');
      replay.style.opacity = 1; replay.style.pointerEvents = 'auto'; credit.style.opacity = 1; credit.style.pointerEvents = 'auto';
      return;
    }
    // a breeze sets the lanterns swinging as they catch light, left to right
    anim(canopyImg, [{ transform: 'skewX(0deg)' }, { transform: 'skewX(-2.6deg)', offset: .22 }, { transform: 'skewX(1.8deg)', offset: .48 }, { transform: 'skewX(-.9deg)', offset: .7 }, { transform: 'skewX(.3deg)', offset: .86 }, { transform: 'skewX(0deg)' }], { duration: 3600, easing: 'ease-in-out', fill: 'none' });
    // the words of love arrive under the lanterns
    const t0 = 1700;
    revealText(sc, [['love-sharing-message', 'wipe', 0, 1800]], t0);
    // family names unroll top to bottom, line by line
    const names = L['family-names-and-names'];
    anim(names, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: t0 + 1100, easing: 'linear' });
    anim(names, [{ webkitMaskPosition: '0 100%', maskPosition: '0 100%' }, { webkitMaskPosition: '0 0%', maskPosition: '0 0%' }], { duration: 6500, delay: t0 + 1100, easing: 'cubic-bezier(.3,.05,.5,1)' })
      .finished.then(() => names.classList.add('is-done')).catch(() => {});
    const end = revealText(sc, [['text-message-notification', 'block', 0, 1400], ['social-media-handle', 'block', 600, 1200]], t0 + 7300);
    later(() => {
      if (scenes[cur] !== sc) return;
      replay.style.pointerEvents = 'auto'; credit.style.pointerEvents = 'auto';
      anim(credit, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
      anim(replay, [{ opacity: 0, transform: 'translate(-50%,16px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 900, easing: E.settle });
    }, end + 200);
    // petals and leaves drift down from the canopy, now and then
    petals(16); later(() => petals(10), 2200); later(() => petals(7), 4500);
    // once every name has appeared, the last petals fade away and no more fall
    later(() => { for (const p of sc.fx.querySelectorAll('.petal,.leaf')) p.animate([{ opacity: getComputedStyle(p).opacity }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).finished.then(() => p.remove()).catch(() => {}); }, end + 200);
  }
  // a few warm glints spill from a lantern as it lights
  function burst([x, y]) {
    for (let i = 0; i < 7; i++) {
      const g = el('i', 'glint' + (i % 3 === 0 ? ' big' : ''), sc.fx);
      g.style.left = x + 'px'; g.style.top = y + 'px';
      const a = rand(0, Math.PI * 2), r = rand(60, 170);
      anim(g, [{ opacity: 0, transform: 'translate3d(0,0,0) scale(.2)' }, { opacity: 1, offset: .25, transform: `translate3d(${Math.cos(a) * r * .4}px,${Math.sin(a) * r * .4}px,0) scale(.8)` }, { opacity: 0, transform: `translate3d(${Math.cos(a) * r}px,${Math.sin(a) * r + 60}px,0) scale(.5)` }], { duration: rand(1100, 1700), delay: rand(0, 250), easing: 'cubic-bezier(.2,.7,.3,1)' })
        .finished.then(() => g.remove()).catch(() => {});
    }
  }
  function petals(n = 7) {
    if (scenes[cur] !== sc) return;
    for (let i = 0; i < n; i++) {
      const lf = el('i', i % 2 ? 'leaf' : 'petal p2', sc.fx);
      const x0 = rand(80, 1270), x1 = x0 + rand(-260, 260), y0 = rand(220, 420), y1 = rand(1500, 2300);
      lf.style.left = 0; lf.style.top = 0;
      anim(lf, [
        { opacity: 0, transform: `translate3d(${x0}px,${y0}px,0) rotate(0deg)` },
        { opacity: .95, offset: .12 },
        { transform: `translate3d(${(x0 + x1) / 2 + rand(-90, 90)}px,${(y0 + y1) / 2}px,0) rotate(${rand(120, 300)}deg)`, offset: .5 },
        { opacity: .9, offset: .85 },
        { opacity: 0, transform: `translate3d(${x1}px,${y1}px,0) rotate(${rand(360, 720)}deg)` },
      ], { duration: rand(5200, 7600), delay: rand(0, 2400), easing: 'cubic-bezier(.35,.15,.55,1)' }).finished.then(() => lf.remove()).catch(() => {});
    }
  }
  sc.leave = () => { loops.forEach(a => a?.cancel()); loops = []; hnt?.hide(); reset(); canopyImg.getAnimations().forEach(a => a.cancel()); arrived = false; };
  return sc;
})();
scenes.push(sLast);

/* =========================================================
   NAVIGATION
   ========================================================= */
const dots = $('.dots'), backBtn = $('.rbtn.back'), nextBtn = $('.rbtn.next');
backBtn.innerHTML = ICON.back; nextBtn.innerHTML = ICON.next; $('.rbtn.music').innerHTML = ICON.mute;
scenes.forEach((s, i) => {
  const b = el('button', '', dots); b.setAttribute('aria-label', `Scene ${i + 1} of ${scenes.length}`);
  b.addEventListener('click', () => go(i, i > cur ? 1 : -1));
});
function syncNav() {
  [...dots.children].forEach((b, i) => { b.dataset.state = i === cur ? 'current' : i <= unlocked ? 'visited' : 'locked'; b.disabled = i > unlocked; });
  backBtn.classList.toggle('is-on', cur > 0);
  nextBtn.classList.toggle('is-on', cur < unlocked);
}
backBtn.addEventListener('click', () => go(cur - 1, -1));
nextBtn.addEventListener('click', () => go(cur + 1, 1));
addEventListener('keydown', e => { if (gateOpen) { if (e.key === 'ArrowLeft') go(cur - 1, -1); if (e.key === 'ArrowRight') go(cur + 1, 1); } });

function complete(sc) {
  const i = scenes.indexOf(sc);
  if (i === cur && i + 1 < scenes.length) { unlocked = Math.max(unlocked, i + 1); go(i + 1, 1, true); }
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function warm(sc) {
  if (!sc) return Promise.resolve();
  const imgs = [...sc.el.querySelectorAll('img[data-src]')];
  for (const im of imgs) if (im.getAttribute('src') !== im.dataset.src) im.src = im.dataset.src;
  return Promise.all(imgs.map(im => im.decode ? im.decode().catch(() => {}) : null));
}
function cool(sc) { for (const im of sc.el.querySelectorAll('img[data-src]')) if (im.getAttribute('src') !== BLANK) im.src = BLANK; }
function keepNear(i) {
  scenes.forEach((sc, k) => { if (Math.abs(k - i) > 1) cool(sc); });
  warm(scenes[i + 1]);
}
async function go(i, dir, viaComplete = false) {
  if (busy || i === cur || i < 0 || i >= scenes.length || i > unlocked) return;
  busy = true;
  const out = scenes[cur], inc = scenes[i];
  document.querySelectorAll('.hint,.chip').forEach(h => h.classList.remove('is-on'));
  // make sure the incoming page's art is loaded before it shows (normally it was preloaded while you were on the page before)
  await Promise.race([warm(inc), new Promise(r => setTimeout(r, 1800))]);
  inc.el.classList.add('is-on');
  device.classList.toggle('night', !!inc.night);
  if (!(dir > 0 && viaComplete && out?.forward)) inc.prepare?.();
  inc.startAmbient?.();
  setBackdrop(inc.key === 'page-2' && i === 2 ? 'page-2' : inc.key);
  if (dir > 0 && viaComplete && out?.forward) {
    await out.forward(inc);
  } else {
    inc.grow?.(120);
    inc.arrive?.(120);
    // plain crossfade for back / dot jumps
    inc.el.style.zIndex = 2; out.el.style.zIndex = 1;
    await done(anim(inc.el, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: E.std }));
  }
  out?.leave?.();
  if (out) { out.el.classList.remove('is-on'); out.el.getAnimations().forEach(a => a.cancel()); out.inner.getAnimations().forEach(a => a.cancel()); out.sheet && out.sheet.getAnimations().forEach(a => a.cancel()); out.inner.style.transformOrigin = ''; out.el.style.zIndex = ''; }
  inc.el.getAnimations().forEach(a => a.cancel());
  inc.el.style.zIndex = '';
  cur = i;
  inc.enter();
  keepNear(i);
  syncNav();
  busy = false;
}

/* =========================================================
   GATE (the intro the team loved — same timeline, polished)
   ========================================================= */
let gateOpen = false;
function buildGate() {
  const g = el('div', 'gate', canvas);
  const light = el('div', 'gate-light', g);
  const flare = el('div', 'gate-flare', g);
  const dust = el('div', 'gate-dust', g);
  const asm = el('div', 'gate-asm', g);
  const by = id => ART['gate-entrance'].find(d => d.id === id);
  const left = makeLayer(by('left'), asm); left.classList.add('door', 'door-left');
  const right = makeLayer(by('right'), asm); right.classList.add('door', 'door-right');
  const border = makeLayer(by('decorative-archway-border'), asm); border.classList.add('border');
  const seam = el('div', 'gate-seam', asm);         // crack of light down the middle
  const logoShadow = makeLayer(by('logo'), asm); logoShadow.classList.add('logo-shadow');   // the medallion's own shadow on the doors
  const logo = makeLayer(by('logo'), asm); logo.classList.add('logo');
  const shine = el('i', 'logo-shine', logo);
  const glitter = el('div', 'gate-glitter', g);     // sparkles that fly out at the viewer
  for (const im of g.querySelectorAll('img[data-src]')) im.src = im.dataset.src;   // the gate always loads at once
  return { g, light, flare, dust, asm, left, right, border, seam, logo, logoShadow, shine, glitter };
}

function sweepShine(node, dur = 1100) {
  return anim(node, [{ backgroundPosition: '120% 0', opacity: 1 }, { backgroundPosition: '-20% 0', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.45,.05,.4,1)' });
}
function glitterBurst(parent, { count = 34, from = 550, spread = 900 } = {}) {
  for (let i = 0; i < count; i++) {
    const g = el('i', 'glint' + (i % 4 === 0 ? ' big' : ''), parent);
    const y = rand(420, 2150), side = i % 2 ? 1 : -1;
    const dx = side * rand(160, 720), dy = rand(-220, 180);
    const sc = rand(.9, 1.9), rot = rand(-90, 90);
    g.style.left = '675px'; g.style.top = y + 'px';
    anim(g, [
      { opacity: 0, transform: `translate3d(${side * rand(0, 30)}px,0,0) scale(.2) rotate(0deg)` },
      { opacity: 1, offset: .18, transform: `translate3d(${dx * .3}px,${dy * .3}px,0) scale(${sc * .7}) rotate(${rot * .3}deg)` },
      { opacity: .9, offset: .55 },
      { opacity: 0, transform: `translate3d(${dx}px,${dy}px,0) scale(${sc}) rotate(${rot}deg)` },
    ], { duration: rand(1300, 2100), delay: from + rand(0, spread), easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
}

async function boot() {
  const G = buildGate();
  // scene 1 waits underneath, text hidden, art pushed in a touch
  s1.el.classList.add('is-on'); cur = 0;
  s1.enter({ fromGate: true });
  setBackdrop('gate-entrance');
  for (const k of Object.keys(s1.L)) if (!s1.L[k].classList.contains('tx')) s1.L[k].style.transform = '';
  s1.inner.style.transform = 'scale(1.25)';
  s1.startAmbient();

  const breathe = loop(G.logo, { dur: 6400, frame: s => ({ transform: `translateZ(3px) scale(${(1 + .012 * (s + 1) / 2).toFixed(4)})` }) });
  const h = hint({ x: 675, y: 1885, label: 'Tap to open the gates', delay: 900 });
  let shineTimer = 0;
  const hitBtn = hitArea(G.g, [0, 0, DW, DH], 'Open the gates', () => openGate());
  hitBtn.style.borderRadius = 0;

  // preload scene art so the doors never open onto blank paper
  await Promise.all([...canvas.querySelectorAll('img[src]')].map(i => i.decode?.().catch(() => {})));
  warm(scenes[1]);   // the next page loads quietly behind the gate

  async function openGate() {
    if (gateOpen) return; gateOpen = true;
    hitBtn.remove(); h.hide(); audio.start();
    breathe?.cancel(); clearInterval(shineTimer); G.shine.getAnimations().forEach(a => a.cancel());
    if (REDUCED) { G.g.remove(); s1.inner.style.transform = ''; s1.revealFromGate(); afterGate(); return; }

    // 0.0s  the tap: the medallion answers with a small lift
    anim(G.logo, [{ transform: 'translateZ(3px) scale(1)' }, { transform: 'translateZ(3px) scale(1.035)', offset: .35 }, { transform: 'translateZ(3px) scale(1)' }], { duration: 650, easing: E.soft });
    anim(G.logoShadow, [{ opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }, { opacity: .8, transform: 'translate3d(0,10px,0) scale(1.03)', offset: .35 }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }], { duration: 650, easing: E.soft });

    // 0.45s  heavy doors: a slow creak, a long swing, a soft settle
    const doorKF = sign => [
      { transform: 'rotateY(0deg)', easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: `rotateY(${sign * 4}deg)`, offset: .12, easing: 'cubic-bezier(.45,.05,.3,1)' },
      { transform: `rotateY(${sign * 84}deg)`, offset: .85, easing: 'cubic-bezier(.2,.6,.35,1)' },
      { transform: `rotateY(${sign * 92}deg)` },
    ];
    anim(G.left, doorKF(1), { duration: 2600, delay: 350, easing: 'linear' });
    anim(G.right, doorKF(-1), { duration: 2600, delay: 350, easing: 'linear' });
    const shade = [{ filter: 'brightness(1)' }, { filter: 'brightness(.97)', offset: .15 }, { filter: 'brightness(.72)', offset: .7 }, { filter: 'brightness(.6)' }];
    anim(G.left.querySelector('img'), shade, { duration: 2600, delay: 350, easing: 'cubic-bezier(.4,0,.4,1)' });
    anim(G.right.querySelector('img'), shade, { duration: 2600, delay: 350, easing: 'cubic-bezier(.4,0,.4,1)' });

    // 0.75s  soft daylight through the gap
    anim(G.flare, [{ opacity: 0, transform: 'scale(.35)' }, { opacity: .3, transform: 'scale(.8)', offset: .34 }, { opacity: .18, transform: 'scale(1.05)', offset: .64 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 2900, delay: 750, easing: E.std });
    anim(G.light, [{ opacity: 0, transform: 'scaleX(.12)' }, { opacity: .4, transform: 'scaleX(.5)', offset: .3 }, { opacity: .22, transform: 'scaleX(1.1)', offset: .7 }, { opacity: 0, transform: 'scaleX(1.4)' }], { duration: 2900, delay: 800, easing: E.std });

    // 1.35s  once the doors have parted (~40° open), the medallion drifts away into the courtyard
    anim(G.logo, [{ transform: 'translateZ(3px) translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translateZ(3px) translate3d(0,-70px,0) scale(0)', opacity: 0 }], { duration: 1250, delay: 1350, easing: 'cubic-bezier(.5,0,.75,.35)' });
    anim(G.logoShadow, [{ opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }, { opacity: 0, transform: 'translate3d(0,40px,0) scale(.6)', offset: .5 }, { opacity: 0, transform: 'translate3d(0,40px,0) scale(0)' }], { duration: 1250, delay: 1350, easing: 'cubic-bezier(.5,0,.75,.35)' });

    // 1.5s  the camera walks through the doorway…
    anim(G.asm, [{ transform: 'scale(1)' }, { transform: 'scale(2.2)' }], { duration: 2500, delay: 1500, easing: E.easeIn });
    // …while the resort settles back into place behind it
    anim(s1.inner, [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 3500, delay: 500, easing: E.settle });

    await wait(3300);
    setBackdrop('page-1');
    s1.revealFromGate();             // names write in just as the push lands
    await wait(800);
    G.g.remove();
    s1.inner.getAnimations().forEach(a => a.cancel()); s1.inner.style.transform = '';
    afterGate();
  }
}
function afterGate() {
  keepNear(0);
  if (/[#&?]all\b/.test(location.hash + location.search)) unlocked = scenes.length - 1;   // review mode: every scene open
  dots.classList.add('is-on');
  syncNav();
}

boot();
