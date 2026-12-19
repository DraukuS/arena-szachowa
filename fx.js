// Rysowanie planszy, animacje figur, cząsteczki i dźwięk.
// FX.set(pos) ustawia figury, FX.move(pos, ruch) animuje ruch (przed pos.make).
const Snd = (() => {
  let ac, out, on = true, nb;
  const init = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const k = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = .5; out.connect(k); k.connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const env = (v, dur, t) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); g.connect(out); return g; };
  const tone = (ty, a, b, dur, v, at = 0) => { if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur); o.connect(env(v, dur, t)); o.start(t); o.stop(t + dur); };
  const noise = (ty, a, b, dur, v, at = 0) => { if (!ac || !on) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; f.type = ty; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, b), t + dur); s.connect(f); f.connect(env(v, dur, t)); s.start(t, Math.random()); s.stop(t + dur); };
  const S = {
    step() { tone('sine', 190, 85, .09, .5); noise('lowpass', 900, 200, .06, .3); },
    pick() { tone('triangle', 420, 560, .05, .12); },
    whoosh() { noise('bandpass', 400, 2400, .16, .25); },
    kamien(p) { tone('sine', 150, 45, .22, .9 * p); noise('lowpass', 2600, 300, .22, .6 * p); for (let i = 0; i < 4; i++) noise('bandpass', 1500 + i * 500, 900, .05, .2, .08 + i * .05); },
    krater(p) { tone('sine', 110, 28, .5, 1.1 * p); noise('lowpass', 900, 80, .45, .9 * p); },
    promien(p) { tone('sawtooth', 1900, 300, .22, .14); tone('sine', 900, 2400, .2, .2); noise('highpass', 3000, 6000, .25, .3 * p); },
    taran(p) { noise('lowpass', 3000, 120, .5, p); tone('sawtooth', 90, 35, .35, .4); },
    ogien(p) { noise('bandpass', 500, 1600, .7, .8 * p); noise('lowpass', 400, 100, .5, .6); },
    lod(p) { for (let i = 0; i < 7; i++) tone('sine', 1800 + Math.random() * 2600, 1200, .16, .12 * p, i * .025); noise('highpass', 4500, 7000, .25, .35 * p); },
    burza(p) { noise('highpass', 900, 200, .12, 1); tone('sawtooth', 900, 50, .25, .3); noise('lowpass', 1800, 60, .9, .9 * p, .05); },
    otchlan(p) { tone('sine', 420, 40, .6, .6); tone('triangle', 60, 300, .4, .3 * p); noise('bandpass', 200, 1200, .5, .3); },
    szach() { tone('square', 330, 320, .12, .12); tone('square', 440, 430, .2, .12, .1); },
    mat() { tone('sine', 90, 25, 1.3, 1.2); noise('lowpass', 4000, 60, 1.3, 1); [220, 277, 330, 440].forEach((f, i) => tone('triangle', f, f, 1.2, .2, .35 + i * .09)); },
    zle() { tone('sawtooth', 210, 70, .4, .25); tone('square', 105, 50, .4, .2); },
    slabo() { tone('triangle', 300, 200, .2, .25); },
    dobrze() { tone('triangle', 660, 660, .12, .2); tone('triangle', 990, 990, .22, .2, .08); },
    genialny() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .45, .22, i * .07)); noise('highpass', 5000, 9000, .5, .12, .2); },
    awans() { [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, .35, .25, i * .06)); },
  };
  return { init, set on(v) { on = v; }, play: (n, p = 1) => { if (ac && on && S[n]) S[n](p); } };
})();

const FX = (() => {
  const $ = i => document.getElementById(i), { from, to, promo, flag, VAL } = Chess;
  const cv = $('cv'), c = cv.getContext('2d'), fv = $('fx'), g = fv.getContext('2d'), wrap = $('wrap'), box = $('box');
  let W = 0, C = 0, PAD = 0, dpr = 1, fd = 1, flip = false, bimg, spr = {}, raf = 0, last = 0, ts = 1, slow = 1, stopT = 0, trauma = 0, now = 0, dirty = true, pulse = 0, dragP = null;
  const tw = [], parts = [], rip = [];
  const st = { pcs: [], last: null, sel: -1, dots: [], check: -1, arrows: [], decals: [], badge: null, cur: -1, coords: true, mark: null, pre: [], predots: false, ua: [], um: [] }; // pre: zaplanowane ruchy, ua/um: strzałki i pola gracza
  const cfg = { pow: 1, style: 'own' };
  const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const E = { out: x => 1 - (1 - x) ** 3, in: x => x * x * x, io: x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2, back: x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2, lin: x => x };
  const STYLES = { own: 'Każda figura po swojemu', ogien: 'Ogień', lod: 'Lód', burza: 'Burza', otchlan: 'Otchłań', kamien: 'Kamień' };
  const OWN = { 1: 'kamien', 2: 'krater', 3: 'promien', 4: 'taran', 5: 'burza', 6: 'otchlan' };
  const COL = { kamien: ['#ffe9b8', '#e7c98f', '#ffffff'], krater: ['#ffd9a0', '#9fe0d2', '#ffffff'], promien: ['#fffbd0', '#8ffff0', '#ffffff'], taran: ['#ff8a3c', '#ffd27a', '#ff5230'], ogien: ['#ff7a2e', '#ffd24a', '#ff4420'], lod: ['#c8f3ff', '#ffffff', '#7fd6f5'], burza: ['#a6ecff', '#ffffff', '#6fb8ff'], otchlan: ['#ff6fae', '#8ff5e2', '#ffffff'] };
  const RATE = {
    geni: { n: 'Genialny', g: '!!', c: '#35e6d2' }, swie: { n: 'Świetny', g: '!', c: '#79bdff' }, best: { n: 'Najlepszy', g: '★', c: '#8be06f' }, dobr: { n: 'Dobry', g: '✓', c: '#c3dca0' },
    ksia: { n: 'Z teorii', g: 'T', c: '#dcb98c' }, wymu: { n: 'Wymuszony', g: '=', c: '#b9c7c8' }, niedo: { n: 'Niedokładność', g: '?!', c: '#ffdc5c' }, blad: { n: 'Błąd', g: '?', c: '#ff9f55' }, kata: { n: 'Katastrofa', g: '??', c: '#ff5548' },
  };

  // ---------- geometria ----------
  const vf = f => flip ? 7 - f : f, vr = r => flip ? r : 7 - r;
  const px = (f, r) => [PAD + (vf(f) + .5) * C, PAD + (vr(r) + .5) * C];
  const pq = s => px(s & 7, s >> 4);
  const at = s => st.pcs.find(p => p.sq === s && !p.dead);
  function resize() {
    const w = box.clientWidth; if (!w) return; dpr = Math.min(2.5, devicePixelRatio || 1); fd = Math.min(1.5, dpr);
    const fw = innerWidth * fd | 0, fh = innerHeight * fd | 0; if (fv.width !== fw || fv.height !== fh) { fv.width = fw; fv.height = fh; }
    if (w !== W || cv.width !== Math.round(w * dpr)) { W = w; PAD = Math.round(W * .048); C = (W - 2 * PAD) / 8; cv.width = cv.height = Math.round(W * dpr); bimg = Art.board(cv.width, PAD * dpr, C * dpr); spr = {}; }
    touch();
  }
  const TINT = { w: '#ffffff', i: '#a8e9ffcc', r: '#ff5a3ccc', k: '#10202acc' };
  const sprite = (p, t = '') => spr[p + t] || (spr[p + t] = Art.sprite(p, C * 1.14 * dpr, TINT[t]));

  // ---------- czas ----------
  const touch = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const tween = (ms, fn, ease = E.lin) => new Promise(r => { tw.push({ t: 0, ms, fn, ease, r }); touch(); });
  const wait = ms => tween(ms, () => {});
  const shake = v => { trauma = Math.min(1.3, trauma + v * cfg.pow); };
  const hold = ms => { stopT = Math.max(stopT, ms * cfg.pow); };
  async function slowmo(k, ms) { if (cfg.pow < 1) return; ts = k; await new Promise(r => setTimeout(r, ms)); for (let i = 1; i <= 8; i++) { ts = k + (1 - k) * i / 8; await new Promise(r => setTimeout(r, 25)); } ts = 1; }

  function frame(t) {
    const rd = Math.max(0, Math.min(40, t - last)); last = t; now = t; raf = 0; let dt = rd * ts * slow;
    if (stopT > 0) { stopT -= rd; dt = 0; }
    for (let i = 0; i < tw.length; i++) { const w = tw[i]; w.t += dt; const k = Math.min(1, w.t / w.ms); w.fn(w.ease(k), k); if (k >= 1) { tw.splice(i--, 1); w.r(); } }
    const s = dt / 1000;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if (p.wait > 0) { p.wait -= s; continue; } p.l += s; if (p.l >= p.m) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } if (p.vx !== undefined) { const d = Math.exp(-(p.dr || 0) * s); p.vx *= d; p.vy = p.vy * d + (p.g || 0) * s; p.x += p.vx * s; p.y += p.vy * s; } if (p.vr) p.a += p.vr * s; }
    for (let i = rip.length - 1; i >= 0; i--) if ((rip[i].t += s) > rip[i].m) rip.splice(i, 1);
    trauma = Math.max(0, trauma - rd / 620); pulse = Math.max(0, pulse - rd);
    const q = trauma * trauma * C * .22; wrap.style.transform = q > .05 ? `translate(${R(-q, q)}px,${R(-q, q)}px) rotate(${R(-q, q) * .05}deg)` : '';
    dirty = false; draw(); drawFx();
    if (tw.length || parts.length || rip.length || trauma > 0 || pulse > 0 || st.sel >= 0 || dragP || dirty) raf = requestAnimationFrame(frame);
  }

  // ---------- plansza ----------
  const off = (x, y) => { let o = 0; for (const r of rip) { const d = Math.hypot(x - r.x, y - r.y) / C, u = r.t * r.v - d; if (u > 0 && u < 2.4) o -= Math.sin(u / 2.4 * Math.PI) * r.a * C * Math.max(0, 1 - d / r.d); } return o; };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  function draw() { if (!bimg) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
    c.drawImage(bimg, 0, 0, W, W);
    if (rip.length) {
      c.fillStyle = '#061418'; c.fillRect(PAD, PAD, 8 * C, 8 * C);
      for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const x = PAD + f * C, y = PAD + r * C, o = off(x + C / 2, y + C / 2), k = 1 - Math.min(.1, o > 0 ? o / C * .4 : 0); c.drawImage(bimg, x * dpr, y * dpr, C * dpr, C * dpr, x + C * (1 - k) / 2, y + o, C * k, C * k); if (o < 0) { c.fillStyle = '#0c3138'; c.fillRect(x + 1, y + o + C - 1, C - 2, -o + 1); } }
    }
    const tile = (s, col, a) => { const [x, y] = pq(s); c.globalAlpha = a; c.fillStyle = col; c.fillRect(x - C / 2 + .5, y - C / 2 + .5 + off(x, y), C - 1, C - 1); c.globalAlpha = 1; };
    if (st.last) for (const s of st.last) tile(s, '#ffcf3d', .68);
    if (st.mark) for (const m of st.mark) tile(m[0], m[1], .7);
    for (const m of st.um) tile(m, '#ff9d4d', .72);
    for (const q of st.pre) { tile(q.a, '#e8503a', .5); tile(q.z, '#e8503a', .68); }
    for (const d of st.decals) decal(d);
    if (st.check >= 0) { const [x, y] = pq(st.check), gr = c.createRadialGradient(x, y, 0, x, y, C * .72); const k = .8 + (pulse ? Math.sin(now / 70) * .2 : 0); gr.addColorStop(0, `rgba(255,40,20,${k})`); gr.addColorStop(1, 'rgba(255,40,20,0)'); c.fillStyle = gr; c.fillRect(x - C / 2, y - C / 2, C, C); }
    if (st.sel >= 0) tile(st.sel, '#63f0d8', .55);
    if (st.coords) { // współrzędne na ramie, żeby figury ich nie zasłaniały
      c.font = `800 ${Math.max(13, PAD * .78)}px "Alegreya Sans",sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#f3e6c6';
      for (let i = 0; i < 8; i++) { const q = PAD + (i + .5) * C, n = flip ? i + 1 : 8 - i, l = 'abcdefgh'[flip ? 7 - i : i]; c.fillText(n, PAD * .5, q); c.fillText(n, W - PAD * .5, q); c.fillText(l, q, W - PAD * .5); }
    }
    for (const m of st.dots) { const [x, y] = pq(to(m)), cap = !st.predots && (at(to(m)) || flag(m) === 2); c.globalAlpha = .9; c.beginPath(); if (cap) { c.strokeStyle = '#0b262d'; c.lineWidth = C * .14; c.arc(x, y, C * .41, 0, 7); c.stroke(); c.strokeStyle = '#ff5f40'; c.lineWidth = C * .085; c.stroke(); } else { c.fillStyle = '#0b262d'; c.arc(x, y, C * .185, 0, 7); c.fill(); c.fillStyle = st.predots ? '#ff8f78' : '#63f0d8'; c.beginPath(); c.arc(x, y, C * .135, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (st.cur >= 0 && document.activeElement === cv && cv.matches(':focus-visible')) { const [x, y] = pq(st.cur); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.strokeRect(x - C / 2 + 2, y - C / 2 + 2, C - 4, C - 4); }
    const L = st.pcs.slice().sort((a, b) => (a.z > .05) - (b.z > .05) || vr(a.r) - vr(b.r)); for (const p of L) if (p !== dragP) drawP(p); 
    for (let i = 0; i < st.pre.length; i++) { const q = st.pre[i]; if (st.pre.slice(i + 1).some(n => n.a === q.z)) continue; const [x, y] = pq(q.z), s = C * 1.14; c.globalAlpha = .82; c.drawImage(sprite(q.p), x - s / 2, y + C * .43 - s * .91 - (q.z === st.sel ? C * .1 : 0), s, s); c.globalAlpha = 1; if (st.pre.length > 1) { c.fillStyle = Art.INK; c.beginPath(); c.arc(x - C * .34, y - C * .34, C * .16, 0, 7); c.fill(); c.fillStyle = '#ffb3a1'; c.font = `800 ${C * .24}px "Alegreya Sans",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, x - C * .34, y - C * .33); } }
    if (dragP) drawP(dragP);
    for (const a of st.arrows) arrow(a); for (const a of st.ua) arrow({ ...a, col: '#ff9d4d' });
    if (st.badge) { const b = st.badge, [x, y] = pq(b.sq), q = RATE[b.k]; const bx = Math.min(W - C * .27, x + C * .36), by = Math.max(C * .27, y - C * .36), r = C * .28 * b.s; if (r > 0) { c.fillStyle = Art.INK; c.beginPath(); c.arc(bx, by, r * 1.17, 0, 7); c.fill(); c.fillStyle = q.c; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.fillStyle = Art.INK; c.font = `800 ${r * 1.35}px "Alegreya Sans",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.g, bx, by + r * .07); } }
  }
  function drawP(p) {
    if (p.a <= 0) return; let [x, y] = px(p.f, p.r), z = p.z; const s = C * 1.14;
    if (p === dragP) { x = p.dx; y = p.dy - C * .15; z = .35; } else if (p.sq === st.sel && !p.dead) z += .13 + Math.sin(now / 190) * .04;
    const o = off(x, y), foot = y + C * .43;
    c.globalAlpha = .34 * p.a * (p.cut ? 1 - p.cut : 1) / (1 + z); c.fillStyle = '#04161a'; c.beginPath(); c.ellipse(x + C * .04, foot - C * .02 + o, C * .33 * p.sx, C * .11, 0, 0, 7); c.fill();
    c.globalAlpha = p.a * (p !== dragP && !p.dead && st.pre.some(q => q.a === p.sq) ? .28 : 1); c.save(); c.translate(x, foot + o - z * C * .62); c.rotate(p.rot); const k = 1 + z * .1; c.scale(p.sx * k, p.sy * k);
    if (p.cut) { const h = s * (1 - p.cut); c.beginPath(); c.moveTo(-s / 2, s * .1); for (let i = 0; i <= 8; i++) c.lineTo(-s / 2 + s * i / 8, -h + Math.sin(i * 2.1 + now / 60) * s * .05); c.lineTo(s / 2, s * .1); c.clip(); }
    c.drawImage(sprite(p.p, p.tint), -s / 2, -s * .91, s, s); c.restore(); c.globalAlpha = 1;
  }
  function arrow({ a, z, col = '#63f0d8' }) {
    const [x, y] = pq(a), [X, Y] = pq(z), d = Math.hypot(X - x, Y - y), n = Math.atan2(Y - y, X - x); if (!d) return;
    c.save(); c.globalAlpha = .9; c.translate(x, y); c.rotate(n); c.beginPath(); const w = C * .085, h = C * .24, e = d - C * .1;
    c.moveTo(C * .3, -w); c.lineTo(e - h * 1.3, -w); c.lineTo(e - h * 1.3, -h); c.lineTo(e, 0); c.lineTo(e - h * 1.3, h); c.lineTo(e - h * 1.3, w); c.lineTo(C * .3, w); c.closePath(); c.lineJoin = 'round'; c.lineWidth = C * .07; c.strokeStyle = Art.INK; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
  }
  function decal(d) {
    const [x, y] = pq(d.sq); let s = d.seed; const q = () => (s = s * 16807 % 2147483647) / 2147483647;
    c.save(); c.globalAlpha = Math.min(1, d.a); c.beginPath(); c.rect(x - C / 2 + 1, y - C / 2 + 1, C - 2, C - 2); c.clip(); c.translate(x, y + off(x, y));
    const rad = (a, b) => { const r = c.createRadialGradient(0, 0, 0, 0, 0, C * .62); r.addColorStop(0, a); r.addColorStop(1, b); c.fillStyle = r; c.fillRect(-C, -C, 2 * C, 2 * C); };
    if (d.k === 'scorch') { rad('rgba(16,12,12,.85)', 'rgba(16,12,12,0)'); c.fillStyle = '#ff6a35'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc((q() - .5) * C * .7, (q() - .5) * C * .7, C * .02, 0, 7); c.fill(); } }
    if (d.k === 'frost') { rad('rgba(225,250,255,.95)', 'rgba(160,230,250,.12)'); c.strokeStyle = '#ffffff'; c.lineWidth = C * .025; for (let i = 0; i < 9; i++) { const a = q() * 7, l = C * (.25 + q() * .35); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.stroke(); } }
    if (d.k === 'void') { rad('rgba(60,10,45,.9)', 'rgba(255,90,160,0)'); }
    if (d.k === 'crack' || d.k === 'big') { c.strokeStyle = '#0a1f24'; const n = d.k === 'big' ? 12 : 7; for (let i = 0; i < n; i++) { let a = i / n * 6.3 + q(), X = 0, Y = 0; c.lineWidth = C * .04; c.beginPath(); c.moveTo(0, 0); for (let j = 0; j < 4; j++) { a += (q() - .5) * .9; X += Math.cos(a) * C * .17; Y += Math.sin(a) * C * .17; c.lineTo(X, Y); } c.stroke(); } }
    c.restore();
  }
  const addDecal = (sq, k, a = 1) => { st.decals = st.decals.filter(d => d.sq !== sq); st.decals.push({ sq, k, a, seed: 1 + (Math.random() * 1e6 | 0) }); };

  // ---------- cząsteczki ----------
  const GL = {};
  const glow = (col, hard) => GL[col + hard] || (GL[col + hard] = (() => { const k = Art.mkc(64), x = k.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, hard ? '#ffffff' : col); r.addColorStop(hard ? .25 : .3, col + (hard ? '' : '99')); r.addColorStop(1, col + '00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return k; })());
  const add = p => { if (parts.length < 900) parts.push({ l: 0, a: 0, ...p }); };
  const sparks = (x, y, n, cols, o = {}) => { n = Math.round(n * cfg.pow); for (let i = 0; i < n; i++) { const a = o.dir === undefined ? R(6.283) : o.dir + R(-1, 1) * (o.spr || .6), v = C * R(2, o.v || 9); add({ k: 'sp', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0) * C, g: (o.g ?? 9) * C, dr: 2.2, m: R(.25, o.m || .8), col: cols[i % cols.length], w: C * R(.02, .055) }); } };
  const puff = (x, y, n, col, o = {}) => { n = Math.round(n * cfg.pow); for (let i = 0; i < n; i++) { const a = R(6.283), v = C * R(.3, o.v || 2.2); add({ k: 'sm', x: x + R(-.15, .15) * C, y: y + R(-.05, .1) * C, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat || .45) - (o.up || 0) * C, dr: 3, m: R(.35, o.m || .9), s: C * R(.2, .5), e: C * R(.6, 1.2), col, o: o.o || .5 }); } };
  const ring = (x, y, col, r = 1.4, m = .45, w = .13, f = 1) => add({ k: 'rg', x, y, e: C * r, m, col, w: C * w, f });
  const flash = (x, y, col, s = 2, m = .22) => add({ k: 'gl', x, y, s: C * s, m, col });
  const full = (col, a = .5, m = .3) => add({ k: 'fs', col, o: a * cfg.pow, m });
  const bolt = (x, y, X, Y, col, m = .3, w = .06, wait = 0) => add({ k: 'bo', x, y, X, Y, col, m, w: C * w, wait, seg: null, at: 0 });
  const stamp = (txt, col, o = {}) => add({ k: 'tx', txt, col, x: W / 2, y: W * (o.y || .5), s: W * (o.s || .24), m: o.m || 1.5 });
  const ripple = (x, y, a = .12, d = 5, v = 11) => { if (cfg.pow) rip.push({ x, y, a: a * cfg.pow, d, v, t: 0, m: (d + 2.5) / v }); };
  const sky = (a = .5) => { if (cfg.pow && $('bolt').animate) $('bolt').animate([{ opacity: a }, { opacity: 0 }, { opacity: a * .7 }, { opacity: 0 }], { duration: 480 }); };
  // rozcięcie grafiki figury na odłamki
  function shards(p, x, y, n, o = {}) {
    if (!cfg.pow) return; n = cfg.pow < 1 ? Math.max(3, n - 2) : n;
    const s = sprite(p, o.tint), S = s.width, cs = S / n, pt = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pt.push([(i + (i % n ? R(-.33, .33) : 0)) * cs, (j + (j % n ? R(-.33, .33) : 0)) * cs]);
    const top = y + C * .43 - C * 1.14 * .91, lx = x - C * .57;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if ((i === 0 || i === n - 1) && j < n / 2 && n > 3 && (p & 7) < 4) continue;
      const q = [pt[j * (n + 1) + i], pt[j * (n + 1) + i + 1], pt[(j + 1) * (n + 1) + i + 1], pt[(j + 1) * (n + 1) + i]], mx = (i + .5) * cs, my = (j + .5) * cs;
      const k = Art.mkc(cs * 1.7), z = k.getContext('2d'); z.translate(cs * .85 - mx, cs * .85 - my); z.beginPath(); q.forEach(v => z.lineTo(v[0], v[1])); z.clip(); z.drawImage(s, 0, 0);
      const X = lx + mx / dpr, Y = top + my / dpr, a = Math.atan2(Y - y, X - x) + R(-.3, .3), v = C * R(1.5, o.v || 6);
      add({ k: 'sh', im: k, x: X, y: Y, w: k.width / dpr, vx: Math.cos(a) * v + (o.dx || 0) * C * R(.5, 1.2), vy: Math.sin(a) * v + (o.dy || 0) * C * R(.5, 1.2) - C * (o.up ?? 2.5), g: C * (o.g ?? 20), dr: .8, vr: R(-11, 11), m: R(.55, o.m || 1.1) });
    }
  }
  function drawFx() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, fv.width, fv.height); if (!parts.length) return;
    const b = box.getBoundingClientRect(); g.setTransform(fd, 0, 0, fd, b.left * fd, b.top * fd); g.lineCap = g.lineJoin = 'round';
    for (const p of parts) {
      if (p.wait > 0) continue; const k = p.l / p.m, q = 1 - k; g.globalCompositeOperation = 'lighter';
      switch (p.k) {
        case 'sp': { g.globalAlpha = Math.min(1, q * 1.6); g.strokeStyle = p.col; g.lineWidth = p.w * (.4 + q * .6); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); break; }
        case 'gl': { const s = p.s * (.6 + k * .6) * 2; g.globalAlpha = q; g.drawImage(glow(p.col, 1), p.x - s / 2, p.y - s / 2, s, s); break; }
        case 'em': { const s = p.s * q; g.globalAlpha = Math.min(1, q * 2); g.drawImage(glow(p.col, 1), p.x - s / 2 + Math.sin(p.l * 9 + p.s) * C * .05, p.y - s / 2, s, s); break; }
        case 'sm': { g.globalCompositeOperation = 'source-over'; const s = (p.s + (p.e - p.s) * E.out(k)) * 1.4; g.globalAlpha = q * p.o; g.drawImage(glow(p.col, 0), p.x - s / 2, p.y - s / 2, s, s); break; }
        case 'rg': { g.globalAlpha = q; g.strokeStyle = p.col; g.lineWidth = p.w * q + .5; g.beginPath(); g.ellipse(p.x, p.y, p.e * E.out(k), p.e * E.out(k) * p.f, 0, 0, 7); g.stroke(); break; }
        case 'sh': { g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, q * 3); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.drawImage(p.im, -p.w / 2, -p.w / 2, p.w, p.w); g.restore(); break; }
        case 'hf': { g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, q * 2); const s = C * 1.14; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.beginPath(); const u = p.sd; g.moveTo(-s, -s * .25 * 1 + 0); g.lineTo(s, s * .25); g.lineTo(s, u * s); g.lineTo(-s, u * s); g.clip(); g.drawImage(p.im, -s / 2, -s / 2, s, s); g.restore(); break; }
        case 'gh': { g.globalCompositeOperation = 'source-over'; g.globalAlpha = q * .4; const s = C * 1.14; g.drawImage(p.im, p.x - s / 2, p.y - s * .91, s, s); break; }
        case 'cf': { g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, q * 3); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.l * 9 + p.w)); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.w * .3, p.w, p.w * .6); g.restore(); break; }
        case 'fs': { g.globalAlpha = q * p.o; g.fillStyle = p.col; g.fillRect(-b.left, -b.top, innerWidth, innerHeight); break; }
        case 'bm': { g.globalAlpha = q; for (const [w, col] of [[p.w * 3, p.col + '55'], [p.w * 1.6, p.col], [p.w * .7, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w * (.3 + q * .7); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.X, p.Y); g.stroke(); } break; }
        case 'bo': {
          if (!p.seg || p.l - p.at > .05) { p.at = p.l; const n = 9, L = Math.hypot(p.X - p.x, p.Y - p.y), nx = -(p.Y - p.y) / L, ny = (p.X - p.x) / L; p.seg = [[p.x, p.y]]; for (let i = 1; i < n; i++) { const o = R(-.09, .09) * L; p.seg.push([p.x + (p.X - p.x) * i / n + nx * o, p.y + (p.Y - p.y) * i / n + ny * o]); } p.seg.push([p.X, p.Y]); }
          g.globalAlpha = Math.min(1, q * 1.8); for (const [w, col] of [[p.w * 3.5, p.col + '44'], [p.w * 1.5, p.col], [p.w * .6, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.seg.forEach(v => g.lineTo(v[0], v[1])); g.stroke(); } break;
        }
        case 'ry': { g.save(); g.translate(p.x, p.y); g.rotate(p.l * 1.3); g.globalAlpha = q * .55; g.fillStyle = p.col; for (let i = 0; i < 12; i++) { g.rotate(.5236); g.beginPath(); g.moveTo(0, 0); g.lineTo(p.s * E.out(k), -p.s * .09); g.lineTo(p.s * E.out(k), p.s * .09); g.fill(); } g.restore(); break; }
        case 'pl': { const w = p.w * (1 - Math.abs(k * 2 - 1) ** 3); g.globalAlpha = .8; for (const [m, col] of [[1, p.col + '66'], [.55, p.col], [.22, '#ffffff']]) { g.fillStyle = col; g.fillRect(p.x - w * m / 2, p.y - p.h, w * m, p.h); } break; }
        case 'dk': { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const s = p.s * Math.sin(Math.min(1, k * 1.05) * Math.PI); g.fillStyle = '#12040f'; g.beginPath(); g.ellipse(p.x, p.y, s, s * .62, 0, 0, 7); g.fill(); g.strokeStyle = p.col; g.lineWidth = C * .05; g.stroke(); break; }
        case 'tx': { g.globalCompositeOperation = 'source-over'; const i = Math.min(1, p.l / .16), sc = 2.4 - 1.4 * E.out(i); g.globalAlpha = Math.min(1, i * 1.5, q * 4); g.save(); g.translate(p.x, p.y); g.rotate(-.06); g.scale(sc, sc); g.font = `800 ${p.s}px "Grenze Gotisch","Alegreya Sans",serif`; const mw = g.measureText(p.txt).width; if (mw > W * .92) g.scale(W * .92 / mw, W * .92 / mw); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = p.s * .2; g.strokeStyle = Art.INK; g.strokeText(p.txt, 0, p.s * .05); g.strokeText(p.txt, 0, 0); g.fillStyle = p.col; g.fillText(p.txt, 0, 0); g.restore(); break; }
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // ---------- śmierć figury ----------
  const gone = p => { const i = st.pcs.indexOf(p); if (i >= 0) st.pcs.splice(i, 1); };
  async function die(v, kind, dx, dy, pw) {
    v.dead = true; const [x, y] = px(v.f, v.r), cl = COL[kind], n = pw > 1.1 ? 6 : 5;
    Snd.play(kind, Math.min(1.2, .6 + pw * .4)); flash(x, y, cl[0], 1.5 + pw * .8);
    if (kind === 'kamien') { gone(v); shards(v.p, x, y, n, { dx: dx * 5, dy: dy * 5 }); sparks(x, y, 16 * pw, cl, { dir: Math.atan2(dy, dx), spr: .9 }); puff(x, y, 6, '#d9c9a0'); ring(x, y, cl[0], 1.2); addDecal(v.sq, 'crack', .75); }
    if (kind === 'krater') { v.sx = 1.5; v.sy = .14; hold(60); await wait(50); gone(v); shards(v.p, x, y, n, { v: 8, up: 5 }); ring(x, y, cl[1], 2.4, .55, .18, .7); ring(x, y, cl[0], 1.4, .4, .12, .7); puff(x, y, 14, '#cfc3a2', { v: 4 }); ripple(x, y, .2 * pw, 5); sparks(x, y, 18, cl, { up: 4 }); addDecal(v.sq, 'big', 1); }
    if (kind === 'promien') { gone(v); const im = sprite(v.p), a = { k: 'hf', im, x, y: y - C * .04, g: C * 5, dr: .4, m: .8 }; add({ ...a, sd: -1, vx: C * 1.6, vy: -C * 2.4, vr: 1.8 }); add({ ...a, sd: 1, vx: -C * 1.2, vy: C * .3, vr: -1.2 }); sparks(x, y, 26 * pw, cl, { g: 2, dir: Math.atan2(dy, dx), spr: .35, v: 15 }); sparks(x, y, 10, cl, { g: 0 }); addDecal(v.sq, 'scorch', .6); }
    if (kind === 'taran') { gone(v); shards(v.p, x, y, n, { dx: dx * 11, dy: dy * 11, up: 1.5, tint: '' }); sparks(x, y, 34 * pw, cl, { dir: Math.atan2(dy, dx), spr: .55, v: 16 }); puff(x, y, 10, '#ff7a3c', { v: 3 }); puff(x, y, 8, '#3a2a26', { v: 3, m: 1.3 }); ring(x, y, cl[0], 1.9); ripple(x, y, .13 * pw, 4); addDecal(v.sq, 'scorch', 1); }
    if (kind === 'ogien') { v.tint = ''; addDecal(v.sq, 'scorch', 1); puff(x, y, 5, '#ff7a3c'); ring(x, y, cl[0], 1.3); await tween(620, k => { v.cut = Math.max(.001, k); if (!cfg.pow) return; const h = y + C * .43 - C * 1.03 * (1 - k); for (let i = 0; i < 3 * cfg.pow; i++) add({ k: 'em', x: x + R(-.33, .33) * C, y: h, vx: R(-.5, .5) * C, vy: -C * R(1, 3.4), m: R(.35, .9), s: C * R(.14, .42), col: cl[i % 3] }); if (R() < .25) puff(x, h, 1, '#2a2224', { up: 2, m: 1.2 }); }, E.io); gone(v); }
    if (kind === 'lod') { v.tint = 'i'; addDecal(v.sq, 'frost', 1); ring(x, y, cl[0], 1.1); for (let i = 0; i < 8 * cfg.pow; i++) add({ k: 'em', x: x + R(-.5, .5) * C, y: y + R(-.5, .4) * C, vx: 0, vy: C * .4, m: .6, s: C * .2, col: cl[0] }); await wait(230); hold(70); shake(.25); gone(v); Snd.play('lod', 1); shards(v.p, x, y, n + 1, { tint: 'i', v: 7, up: 3.5 }); sparks(x, y, 26 * pw, cl, { v: 10 }); ring(x, y, cl[1], 1.8); puff(x, y, 8, '#dff8ff', { m: 1.2 }); }
    if (kind === 'burza') { for (let i = 0; i < 2 + Math.round(pw); i++) bolt(x + R(-2.5, 2.5) * C, -C * 2.5, x, y - C * .2, cl[i % 3], .3, .08, i * .06); sky(.35); full('#bfefff', .22, .2); v.tint = 'w'; await wait(60); v.tint = 'k'; await wait(50); v.tint = 'w'; await wait(60); gone(v); shards(v.p, x, y, n + 1, { tint: 'k', v: 3, up: 5, g: -3, m: .9 }); sparks(x, y, 30 * pw, cl, { v: 13 }); ring(x, y, cl[0], 2); for (let i = 0; i < 4; i++) { const a = R(6.28); bolt(x, y, x + Math.cos(a) * C * R(1, 2.2), y + Math.sin(a) * C * R(1, 2.2), cl[0], .25, .035); } addDecal(v.sq, 'scorch', .85); }
    if (kind === 'otchlan') { addDecal(v.sq, 'void', 1); add({ k: 'dk', x, y: y + C * .15, s: C * .75, m: .62, col: cl[0] }); for (let i = 0; i < 20 * cfg.pow; i++) { const a = R(6.28), d = C * R(.8, 1.8); add({ k: 'em', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.1, vy: -Math.sin(a) * d * 2.1, m: .46, s: C * .24, col: cl[i % 2] }); } await tween(430, k => { v.rot = k * 9; v.sx = v.sy = 1 - k; v.z = k * .12; }, E.in); gone(v); ring(x, y, cl[0], 2.1, .5, .16); flash(x, y, cl[0], 2.4); sparks(x, y, 22 * pw, cl, { g: 0, v: 11 }); ripple(x, y, .1, 4); }
  }

  // ---------- ruchy ----------
  const trail = p => { if (cfg.pow && R() < .8) { const [x, y] = px(p.f, p.r); add({ k: 'gh', im: sprite(p.p), x, y: y + C * .43 - p.z * C * .62, m: .2 }); } };
  const settle = p => { if (!cfg.pow) return Promise.resolve(); return tween(170, k => { const s = Math.sin(k * Math.PI) * (1 - k * .4); p.sx = 1 + s * .2; p.sy = 1 - s * .2; }).then(() => { p.sx = p.sy = 1; }); };
  const rest = (p, s) => { p.f = s & 7; p.r = s >> 4; p.z = p.rot = 0; p.sx = p.sy = p.a = 1; p.tint = ''; };
  function clear() { st.sel = -1; st.dots = []; st.predots = false; st.arrows = []; st.badge = null; st.mark = null; st.check = -1; }
  async function walk(p, z, drag) {
    const f0 = p.f, r0 = p.r, F = z & 7, Q = z >> 4, d = Math.hypot(F - f0, Q - r0), kn = (p.p & 7) === 2, pw = cfg.pow; p.sq = z;
    if (drag) { p.f = F; p.r = Q; if (pw) await tween(90, k => { p.z = .35 * (1 - k); }, E.in); }
    else await tween(pw ? (kn ? 290 : 130 + d * 26) : 130, (k, t) => { p.f = f0 + (F - f0) * k; p.r = r0 + (Q - r0) * k; p.z = Math.sin(t * Math.PI) * (kn ? .95 : .16) * (pw ? 1 : .3); if (d > 1.6 && !kn) trail(p); }, kn ? E.io : E.io);
    rest(p, z); p.sq = z; Snd.play('step'); const [x, y] = px(F, Q);
    if (pw) { puff(x, y + C * .34, kn ? 8 : 4, '#e8dcba', { o: .4, m: .5 }); if (kn) { ripple(x, y, .06, 3); shake(.12); } settle(p); }
  }
  async function attack(p, v, z, drag, kind) {
    const ty = p.p & 7, f0 = p.f, r0 = p.r, F = z & 7, Q = z >> 4; kind = kind || (cfg.style === 'own' ? OWN[ty] : cfg.style);
    const s0 = p.from0 ?? [f0, r0], [ax, ay] = px(...s0), [bx, by] = px(F, Q), D = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / D, dy = (by - ay) / D, d = Math.hypot(F - f0, Q - r0);
    const val = VAL[v.p & 7] || 1000, pw = .7 + Math.min(1, val / 900) * .8, cl = COL[kind]; p.sq = z;
    if (!cfg.pow) { gone(v); await walk(p, z, drag); return; }
    if (drag) { p.f = F; p.r = Q; p.z = .9; }
    if (kind === 'promien') { for (let i = 0; i < 12 * cfg.pow; i++) { const a = R(6.28); add({ k: 'em', x: ax + Math.cos(a) * C * .9, y: ay + Math.sin(a) * C * .9, vx: -Math.cos(a) * C * 5, vy: -Math.sin(a) * C * 5, m: .17, s: C * .25, col: cl[i % 2] }); } await wait(130); add({ k: 'bm', x: ax, y: ay, X: bx + dx * C * .7, Y: by + dy * C * .7, w: C * .14, m: .38, col: cl[1] }); }
    if (drag) await tween(95, k => { p.z = .9 * (1 - k); }, E.in);
    else if (ty === 2) { await tween(90, k => { p.sy = 1 - k * .22; p.sx = 1 + k * .16; }, E.out); await tween(330, (k, t) => { p.f = f0 + (F - f0) * k; p.r = r0 + (Q - r0) * k; p.z = Math.sin(Math.min(1, t * 1.04) * Math.PI) * 1.5; p.sy = 1 + .14 * Math.sin(t * 6); p.sx = 1; p.rot = Math.sin(t * Math.PI) * -.22; }, E.io); }
    else {
      const b = ty === 4 ? .3 : .17; if (ty >= 5) await tween(150, k => { p.z = k * .4; }, E.out); else await tween(95, k => { p.f = f0 - (F - f0) / (d || 1) * b * k; p.r = r0 - (Q - r0) / (d || 1) * b * k; p.rot = -.1 * k * Math.sign(dx || 1); }, E.out);
      const f1 = p.f, r1 = p.r, z1 = p.z; Snd.play('whoosh');
      await tween(95 + d * 15, k => { p.f = f1 + (F - f1) * k; p.r = r1 + (Q - r1) * k; p.z = z1 * (1 - k); p.rot = .16 * Math.sign(dx || 1); trail(p); if (ty === 4 || kind === 'ogien' || kind === 'taran') { const [x, y] = px(p.f, p.r); sparks(x, y + C * .35, 3, cl, { dir: Math.atan2(-dy, -dx), spr: .5, v: 6, m: .4 }); puff(x, y + C * .35, 1, kind === 'lod' ? '#dff8ff' : '#d9c9a0', { m: .5 }); } }, E.in);
    }
    hold(35 + pw * 45); shake(.28 + pw * .32); if (val >= 900 && cfg.pow === 1) { slowmo(.3, 420); full(cl[0], .3, .35); sky(.3); }
    const dead = die(v, kind, dx, dy, pw); rest(p, z); settle(p); await Promise.race([dead, wait(260)]); await wait(120);
  }
  async function castle(pos, m) {
    const a = from(m), z = to(m), k = at(a), k2 = z > a, ra = k2 ? a + 3 : a - 4, rb = k2 ? a + 1 : a - 1, r = at(ra); k.sq = z; r.sq = rb;
    const go = (p, s, h, ms) => { const f0 = p.f, F = s & 7; return tween(ms, (q, t) => { p.f = f0 + (F - f0) * q; p.z = Math.sin(t * Math.PI) * h; }, E.io).then(() => { rest(p, s); Snd.play('step'); settle(p); }); };
    if (!cfg.pow) { await Promise.all([go(k, z, .1, 150), go(r, rb, .1, 150)]); return; }
    await Promise.all([go(k, z, .25, 330), go(r, rb, 1.1, 380)]); Snd.play('krater', .5); shake(.22);
    for (const s of [z, rb]) { const [x, y] = pq(s); add({ k: 'pl', x, y: y + C * .4, w: C * .8, h: C * 2.6, m: .55, col: '#63f0d8' }); ring(x, y + C * .3, '#63f0d8', 1.1, .5, .1, .5); puff(x, y + C * .3, 5, '#e8dcba'); } ripple(...pq(z), .08, 4); await wait(160);
  }
  async function promote(s, np) {
    const p = at(s), [x, y] = pq(s); if (!cfg.pow) { p.p = np; touch(); return; }
    Snd.play('awans'); add({ k: 'pl', x, y: y + C * .42, w: C, h: C * 4, m: .85, col: '#ffd75e' }); p.tint = 'w';
    await tween(260, k => { p.z = k * .8; p.sx = 1 - k * .5; p.sy = 1 + k * .4; if (R() < .7) add({ k: 'em', x: x + R(-.5, .5) * C, y: y + C * .4, vx: 0, vy: -C * R(3, 7), m: .5, s: C * .3, col: '#ffe9a0' }); }, E.in);
    p.p = np; flash(x, y - C * .4, '#ffe9a0', 3); await tween(170, k => { p.z = .8 + .5 * k; p.sx = p.sy = .6 + .7 * k; }, E.back); p.tint = ''; await tween(120, k => { p.z = 1.3 * (1 - k); p.sx = p.sy = 1.3 - .3 * k; }, E.in);
    rest(p, s); shake(.5); ripple(x, y, .16, 5); ring(x, y, '#ffd75e', 2.3, .55, .16, .7); sparks(x, y, 34, ['#ffe9a0', '#ffffff', '#ffb84a'], { up: 4 }); puff(x, y, 9, '#e8dcba', { v: 3.5 }); Snd.play('krater', .6); settle(p); await wait(140);
  }
  async function move(pos, m, o = {}) {
    const a = from(m), z = to(m), f = flag(m), p = at(a); if (!p) return; clear(); st.last = [a, z];
    for (const d of st.decals) d.a -= .22; st.decals = st.decals.filter(d => d.a > 0);
    if (f === 3) await castle(pos, m);
    else { const xs = f === 2 ? z + (pos.t ? 16 : -16) : z, v = pos.b[xs] ? at(xs) : null; p.from0 = [a & 7, a >> 4]; if (v && v !== p) await attack(p, v, z, o.drag, o.kind); else await walk(p, z, o.drag); p.from0 = undefined; if (promo(m)) await promote(z, promo(m) | pos.t); }
    touch();
  }
  // ---------- zdarzenia ----------
  function check(k, by) {
    st.check = k; pulse = 1100; Snd.play('szach'); const [x, y] = pq(k); if (!cfg.pow) { touch(); return; }
    for (const s of by) { const [a, b] = pq(s); add({ k: 'bm', x: a, y: b, X: x, Y: y, w: C * .09, m: .5, col: '#ff4a30' }); } ring(x, y, '#ff4a30', 1.4); ring(x, y, '#ff4a30', 2, .6, .08); shake(.22);
    const p = at(k); if (p) tween(380, t => { p.rot = Math.sin(t * 30) * .1 * (1 - t); });
  }
  async function mate(k, by, win) {
    const p = at(k), [x, y] = pq(k), L = p.p & 8; st.check = k; pulse = 2500;
    if (!cfg.pow) { p.rot = 1.4; stamp('Mat', win ? '#63f0d8' : '#ff5f40'); Snd.play('mat'); return; }
    for (const s of by) { const [a, b] = pq(s); add({ k: 'bm', x: a, y: b, X: x, Y: y, w: C * .12, m: .9, col: '#ff4a30' }); }
    Snd.play('szach'); ts = .6; addDecal(k, 'big', 1.4);
    await tween(520, t => { p.rot = Math.sin(t * 60) * .13 * t; p.tint = t > .8 ? 'w' : t > .55 ? 'r' : ''; if (R() < .5) sparks(x, y, 2, ['#ff8a6a', '#ffffff'], { up: 2 }); trauma = Math.max(trauma, t * .5); });
    ts = 1; hold(150); gone(p); Snd.play('mat'); full('#ffffff', .45, .4); sky(.45); trauma = 1.25;
    for (let i = 0; i < 3; i++) shards(p.p, x, y, 6, { v: 8 + i * 4, up: 4, m: 1.6 });
    for (let i = 0; i < 4; i++) ring(x, y, i % 2 ? '#ffffff' : '#ff5f40', 3 + i * 2.2, .7 + i * .16, .24); sparks(x, y, 110, ['#ff8a5a', '#ffe9a0', '#ffffff'], { v: 22, m: 1.3 }); puff(x, y, 20, '#e8dcba', { v: 6, m: 1.4 });
    ripple(x, y, .34, 11, 12); slowmo(.35, 650);
    const [kf, kr] = [k & 7, k >> 4], far = [];
    for (const q of st.pcs.filter(q => (q.p & 8) === L)) { const d = Math.hypot(q.f - kf, q.r - kr), s = (vf(q.f) - vf(kf)) >= 0 ? 1 : -1, f0 = q.f; far.push(wait(90 + d * 85).then(() => { Snd.play('step'); const [a, b] = px(q.f, q.r); puff(a, b + C * .3, 3, '#e8dcba'); return tween(430, (t, r) => { q.rot = s * 1.45 * t; q.z = Math.sin(r * Math.PI) * .35; q.f = f0 + (flip ? -s : s) * .12 * t; q.a = 1 - .35 * t; }, E.io); })); }
    stamp('Mat', win ? '#8ffbe8' : '#ff7a5e', { m: 2.2, s: .34 }); if (win) confetti(); await Promise.all(far); touch();
  }
  function confetti() { for (let i = 0; i < 90 * cfg.pow; i++) { const L = i % 2; add({ k: 'cf', x: L ? -C * .3 : W + C * .3, y: W * .75, vx: (L ? 1 : -1) * C * R(3, 13), vy: -C * R(7, 17), g: C * 13, dr: .9, vr: R(-6, 6), m: R(1.4, 2.8), w: C * R(.12, .26), col: ['#ff5f40', '#63d8c5', '#f3e6c6', '#ffd75e'][i % 4] }); } touch(); }
  async function badge(s, k) {
    const b = st.badge = { sq: s, k, s: 0 }, [x, y] = pq(s), q = RATE[k];
    if (k === 'geni' && cfg.pow) { Snd.play('genialny'); slowmo(.45, 420); add({ k: 'ry', x, y, s: C * 3.6, m: 1.4, col: q.c }); ring(x, y, q.c, 3, .8, .14); ring(x, y, '#ffffff', 2, .6); sparks(x, y, 60, [q.c, '#ffffff', '#c8fff6'], { g: 3, v: 14, m: 1.2 }); full(q.c, .25, .5); stamp('Genialny!', q.c, { y: .2, s: .17, m: 1.5 }); sky(.3); }
    else if (k === 'swie' && cfg.pow) { Snd.play('dobrze'); add({ k: 'ry', x, y, s: C * 2, m: .9, col: q.c }); ring(x, y, q.c, 1.8); sparks(x, y, 22, [q.c, '#ffffff'], { g: 3 }); }
    else if (k === 'best') { Snd.play('dobrze'); if (cfg.pow) { ring(x, y, q.c, 1.2); sparks(x, y, 10, [q.c, '#ffffff'], { g: 4 }); } }
    else if (k === 'kata') { Snd.play('zle'); if (cfg.pow) { shake(.65); full('#ff2a1a', .3, .45); addDecal(s, 'big', 1); ring(x, y, q.c, 2.2); ripple(x, y, .13, 5, 8); stamp('Katastrofa', q.c, { y: .2, s: .15, m: 1.2 }); } }
    else if (k === 'blad') { Snd.play('slabo'); shake(.25); if (cfg.pow) ring(x, y, q.c, 1.4); }
    await tween(230, t => { b.s = t; }, E.back); b.s = 1; touch();
  }
  async function wrong(s) { Snd.play('zle'); shake(.35); st.mark = [[s, '#ff4a38']]; const [x, y] = pq(s); if (cfg.pow) { ring(x, y, '#ff4a38', 1.3); full('#ff2a1a', .14, .3); } await wait(320); st.mark = null; touch(); }
  function right(s, n = 1) { const [x, y] = pq(s); Snd.play('dobrze'); st.mark = [[s, '#63f0d8']]; if (cfg.pow) { ring(x, y, '#63f0d8', 1.2 + n * .1, .4); sparks(x, y, 10 + n * 2, ['#63f0d8', '#ffffff', '#ffd75e'], { v: 7 + n * .5 }); ripple(x, y, .05 + Math.min(.12, n * .008), 3); } touch(); }
  function set(pos, o = {}) {
    tw.length = 0; ts = 1; clear(); st.last = o.last || null; if (!o.keep) st.decals = []; st.pcs = []; st.ua = []; st.um = []; st.pre = [];
    for (let s = 0; s < 120; s++) if (!(s & 136) && pos.b[s]) st.pcs.push({ p: pos.b[s], sq: s, f: s & 7, r: s >> 4, z: 0, sx: 1, sy: 1, rot: 0, a: 1, tint: '', cut: 0 });
    if (o.drop && cfg.pow) for (const p of st.pcs) { p.a = 0; const w = (vf(p.f) + (p.p & 8 ? 7 - p.r : p.r) * 1.5) * 32; wait(w).then(() => tween(250, (k, t) => { p.a = Math.min(1, t * 4); p.z = 2.4 * (1 - k); }, E.in)).then(() => { rest(p, p.sq); const [x, y] = px(p.f, p.r); puff(x, y + C * .34, 2, '#e8dcba', { o: .35, m: .4 }); settle(p); if ((p.f & 1) === 0) Snd.play('step'); if ((p.p & 7) > 3) shake(.06); }); }
    touch();
  }
  const hit = (cx, cy) => { const b = box.getBoundingClientRect(), x = cx - b.left - PAD, y = cy - b.top - PAD, i = Math.floor(x / C), j = Math.floor(y / C); return i < 0 || j < 0 || i > 7 || j > 7 ? -1 : vr(j) * 16 + vf(i); };
  function drag(s, cx, cy) { if (s < 0) { dragP = null; touch(); return; } const p = at(s); if (!p) return; const b = box.getBoundingClientRect(); p.dx = cx - b.left; p.dy = cy - b.top; dragP = p; touch(); }
  addEventListener('resize', resize); new ResizeObserver(resize).observe(box); document.fonts?.ready.then(touch);
  addEventListener('scroll', () => { if (parts.length) touch(); }, { passive: true });
  return { st, cfg, STYLES, RATE, OWN, resize, touch, set, move, check, mate, badge, wrong, right, confetti, stamp, hit, drag, wait, sky, clear, get flip() { return flip; }, set flip(v) { flip = v; touch(); }, set slow(v) { slow = v; }, get busy() { return tw.length > 0; } };
})();
