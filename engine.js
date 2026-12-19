// Silnik szachowy: pełne zasady, wyszukiwanie ruchów i bot.
// Działa na stronie (zasady) i jako Web Worker (liczenie ruchów).
// Pole = rząd*16 + kolumna (a1 = 0). Figura = typ 1..6, czarne +8.
const Chess = (() => {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const L = ' PNBRQK', PL = ['', '', 'S', 'G', 'W', 'H', 'K'];
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const DN = [33, 31, 18, 14, -33, -31, -18, -14], DB = [17, 15, -17, -15], DR = [16, 1, -16, -1], DK = [...DB, ...DR];
  const DIRS = [0, 0, DN, DB, DR, DK, DK];
  // Tablice wartości pól (od strony białych, rząd 8 na górze)
  const PST = {
    [P]: [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,27,27,10,5,5,0,0,0,25,25,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-25,-25,10,10,5,0,0,0,0,0,0,0,0],
    [N]: [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-30,-30,-30,-30,-30,-30,-50],
    [B]: [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-20,-10,-10,-20,-10,-20],
    [R]: [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    [Q]: [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    [K]: [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20],
  };
  const KEND = [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
  // rozwinięcie do tablicy [figura][pole]
  const T = [], TK = [new Int16Array(128), new Int16Array(128)];
  for (let p = 0; p < 16; p++) {
    const t = new Int16Array(128), ty = p & 7;
    if (ty >= 1 && ty <= 6) for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const i = (p & 8 ? r : 7 - r) * 8 + f;
      t[r * 16 + f] = VAL[ty] + PST[ty][i];
      if (ty === K) TK[p >> 3][r * 16 + f] = KEND[i];
    }
    T.push(t);
  }
  const PASS = [0, 5, 10, 20, 40, 70, 120, 0];
  // Zobrist
  let sd = 20251;
  const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd | 0; };
  const Z1 = new Int32Array(16 * 128).map(rnd), Z2 = new Int32Array(16 * 128).map(rnd);
  const ZS = [rnd(), rnd()], ZC = Array.from({ length: 16 }, () => [rnd(), rnd()]), ZE = Array.from({ length: 128 }, () => [rnd(), rnd()]);
  const CM = new Uint8Array(128).fill(15);
  CM[0] = 13; CM[7] = 14; CM[4] = 12; CM[112] = 7; CM[119] = 11; CM[116] = 3;

  const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7, flag = m => m >> 17 & 7;
  const mk = (a, b, p = 0, f = 0) => a | b << 7 | p << 14 | f << 17; // f: 1 podwójny pion, 2 w przelocie, 3 roszada
  const name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  const sq = n => n.charCodeAt(0) - 97 + (n.charCodeAt(1) - 49) * 16;
  const uci = m => name(from(m)) + name(to(m)) + (promo(m) ? L[promo(m)].toLowerCase() : '');

  class Pos {
    constructor(fen = START) { this.load(fen); }
    load(fen) {
      const [bd, t, c, e, h, n] = fen.trim().split(/\s+/);
      this.b = new Uint8Array(128); this.k = [-1, -1]; this.st = [];
      let r = 7, f = 0;
      for (const ch of bd) {
        if (ch === '/') { r--; f = 0; } else if (ch > '0' && ch < '9') f += +ch;
        else { const ty = L.indexOf(ch.toUpperCase()), p = ty | (ch > 'Z' ? 8 : 0); if (ty < 1 || f > 7 || r < 0) throw Error('FEN'); this.b[r * 16 + f] = p; if (ty === K) this.k[p >> 3] = r * 16 + f; f++; }
      }
      if (this.k[0] < 0 || this.k[1] < 0) throw Error('FEN');
      this.t = t === 'b' ? 8 : 0; this.c = 0;
      for (const x of c || '-') this.c |= { K: 1, Q: 2, k: 4, q: 8 }[x] || 0;
      const has = (s, p) => this.b[s] === p;
      if (!has(4, K) || !has(7, R)) this.c &= ~1; if (!has(4, K) || !has(0, R)) this.c &= ~2;
      if (!has(116, K | 8) || !has(119, R | 8)) this.c &= ~4; if (!has(116, K | 8) || !has(112, R | 8)) this.c &= ~8;
      this.e = e && e !== '-' ? sq(e) : -1; this.h = +h || 0; this.n = +n || 1;
      this.h1 = this.h2 = 0;
      for (let s = 0; s < 120; s++) if (!(s & 136) && this.b[s]) { this.h1 ^= Z1[this.b[s] * 128 + s]; this.h2 ^= Z2[this.b[s] * 128 + s]; }
      this.h1 ^= ZC[this.c][0]; this.h2 ^= ZC[this.c][1];
      if (this.e >= 0) { this.h1 ^= ZE[this.e][0]; this.h2 ^= ZE[this.e][1]; }
      if (this.t) { this.h1 ^= ZS[0]; this.h2 ^= ZS[1]; }
      return this;
    }
    fen() {
      let o = '';
      for (let r = 7; r >= 0; r--) { let g = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) g++; else { if (g) o += g; g = 0; o += p & 8 ? L[p & 7].toLowerCase() : L[p]; } } if (g) o += g; if (r) o += '/'; }
      const c = (this.c & 1 ? 'K' : '') + (this.c & 2 ? 'Q' : '') + (this.c & 4 ? 'k' : '') + (this.c & 8 ? 'q' : '');
      return `${o} ${this.t ? 'b' : 'w'} ${c || '-'} ${this.e >= 0 ? name(this.e) : '-'} ${this.h} ${this.n}`;
    }
    // czy pole s jest bite przez kolor c (0 / 8)
    hit(s, c) {
      const b = this.b, d = c ? 16 : -16;
      if (!(s + d + 1 & 136) && b[s + d + 1] === (P | c)) return true;
      if (!(s + d - 1 & 136) && b[s + d - 1] === (P | c)) return true;
      for (let i = 0; i < 8; i++) { const x = s + DN[i]; if (!(x & 136) && b[x] === (N | c)) return true; }
      for (let i = 0; i < 8; i++) {
        const v = DK[i]; let x = s + v, first = true;
        while (!(x & 136)) {
          const p = b[x];
          if (p) { if ((p & 8) === c) { const y = p & 7; if (y === Q || y === (i < 4 ? B : R) || (first && y === K)) return true; } break; }
          x += v; first = false;
        }
      }
      return false;
    }
    check(c = this.t) { return this.hit(this.k[c >> 3], c ^ 8); }
    pseudo(caps) {
      const b = this.b, us = this.t, out = [];
      for (let s = 0; s < 120; s++) {
        if (s & 136) { s += 7; continue; }
        const p = b[s]; if (!p || (p & 8) !== us) continue;
        const y = p & 7;
        if (y === P) {
          const d = us ? -16 : 16, last = us ? 0 : 7;
          const add = (x, f = 0) => { if (x >> 4 === last) { out.push(mk(s, x, Q)); if (!caps) out.push(mk(s, x, N), mk(s, x, R), mk(s, x, B)); } else out.push(mk(s, x, 0, f)); };
          let x = s + d;
          if (!b[x]) { if (!caps || x >> 4 === last) add(x); if (!caps && s >> 4 === (us ? 6 : 1) && !b[x + d]) add(x + d, 1); }
          for (const v of [d + 1, d - 1]) { x = s + v; if (x & 136) continue; if (b[x] && (b[x] & 8) !== us) add(x); else if (x === this.e && !b[x]) add(x, 2); }
        } else {
          const ds = DIRS[y];
          for (let i = 0; i < ds.length; i++) {
            let x = s + ds[i];
            while (!(x & 136)) { if (!b[x]) { if (!caps) out.push(mk(s, x)); } else { if ((b[x] & 8) !== us) out.push(mk(s, x)); break; } if (y === N || y === K) break; x += ds[i]; }
          }
          if (y === K && !caps) {
            const ks = us ? 4 : 1, qs = us ? 8 : 2, o = us ^ 8;
            if (this.c & ks && !b[s + 1] && !b[s + 2] && !this.hit(s, o) && !this.hit(s + 1, o)) out.push(mk(s, s + 2, 0, 3));
            if (this.c & qs && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.hit(s, o) && !this.hit(s - 1, o)) out.push(mk(s, s - 2, 0, 3));
          }
        }
      }
      return out;
    }
    put(s, p) { this.b[s] = p; this.h1 ^= Z1[p * 128 + s]; this.h2 ^= Z2[p * 128 + s]; }
    del(s) { const p = this.b[s]; this.b[s] = 0; this.h1 ^= Z1[p * 128 + s]; this.h2 ^= Z2[p * 128 + s]; return p; }
    make(m) { // zwraca false, gdy król zostałby bity (ruch i tak trzeba cofnąć)
      const a = from(m), z = to(m), f = flag(m), us = this.t;
      const u = { m, c: this.c, e: this.e, h: this.h, h1: this.h1, h2: this.h2, x: 0, p: this.b[a] };
      this.st.push(u);
      if (this.e >= 0) { this.h1 ^= ZE[this.e][0]; this.h2 ^= ZE[this.e][1]; }
      this.e = -1; this.h++;
      if (f === 2) u.x = this.del(z + (us ? 16 : -16)); else if (this.b[z]) u.x = this.del(z);
      const p = this.del(a); this.put(z, promo(m) ? promo(m) | us : p);
      if (u.x || (p & 7) === P) this.h = 0;
      if ((p & 7) === K) { this.k[us >> 3] = z; if (f === 3) { const ra = z > a ? a + 3 : a - 4, rb = z > a ? a + 1 : a - 1; this.put(rb, this.del(ra)); } }
      if (f === 1) { // tylko gdy bicie w przelocie jest realne
        const o = P | us ^ 8;
        if ((!(z + 1 & 136) && this.b[z + 1] === o) || (!(z - 1 & 136) && this.b[z - 1] === o)) { this.e = a + z >> 1; this.h1 ^= ZE[this.e][0]; this.h2 ^= ZE[this.e][1]; }
      }
      const nc = this.c & CM[a] & CM[z];
      if (nc !== this.c) { this.h1 ^= ZC[this.c][0] ^ ZC[nc][0]; this.h2 ^= ZC[this.c][1] ^ ZC[nc][1]; this.c = nc; }
      this.t ^= 8; if (us) this.n++;
      this.h1 ^= ZS[0]; this.h2 ^= ZS[1];
      return !this.hit(this.k[us >> 3], this.t);
    }
    undo() {
      const u = this.st.pop(), m = u.m, a = from(m), z = to(m), f = flag(m);
      this.t ^= 8; const us = this.t; if (us) this.n--;
      this.b[a] = u.p; this.b[z] = 0;
      if (f === 2) this.b[z + (us ? 16 : -16)] = u.x; else if (u.x) this.b[z] = u.x;
      if ((u.p & 7) === K) { this.k[us >> 3] = a; if (f === 3) { const ra = z > a ? a + 3 : a - 4, rb = z > a ? a + 1 : a - 1; this.b[ra] = this.b[rb]; this.b[rb] = 0; } }
      this.c = u.c; this.e = u.e; this.h = u.h; this.h1 = u.h1; this.h2 = u.h2;
      return m;
    }
    nullMove() { this.st.push({ m: 0, c: this.c, e: this.e, h: this.h, h1: this.h1, h2: this.h2 }); if (this.e >= 0) { this.h1 ^= ZE[this.e][0]; this.h2 ^= ZE[this.e][1]; } this.e = -1; this.h = 0; this.t ^= 8; this.h1 ^= ZS[0]; this.h2 ^= ZS[1]; }
    nullUndo() { const u = this.st.pop(); this.t ^= 8; this.e = u.e; this.h = u.h; this.h1 = u.h1; this.h2 = u.h2; }
    moves(s) { return this.pseudo().filter(m => (s === undefined || from(m) === s) && (this.make(m), !this.hit(this.k[(this.t ^ 8) >> 3], this.t) | (this.undo(), 0))); }
    reps() { let c = 1; for (let i = this.st.length - 2; i >= 0 && i >= this.st.length - this.h; i -= 2) if (this.st[i].h1 === this.h1 && this.st[i].h2 === this.h2) c++; return c; }
    bare() { // za mało materiału na mata
      let mi = 0, bs = [0, 0], nn = 0;
      for (let s = 0; s < 120; s++) if (!(s & 136)) { const y = this.b[s] & 7; if (y === P || y === R || y === Q) return false; if (y === N) { mi++; nn++; } if (y === B) { mi++; bs[(s >> 4) + s & 1]++; } }
      return mi < 2 || (!nn && (!bs[0] || !bs[1]));
    }
    status() {
      if (!this.moves().length) return this.check() ? 'mat' : 'pat';
      if (this.bare()) return 'material'; if (this.h >= 100) return '50'; if (this.reps() >= 3) return 'powt';
      return '';
    }
    san(m) { // polski zapis: K H W G S
      const f = flag(m); let s;
      if (f === 3) s = to(m) > from(m) ? 'O-O' : 'O-O-O';
      else {
        const y = this.b[from(m)] & 7, x = this.b[to(m)] || f === 2;
        if (y === P) s = (x ? name(from(m))[0] + 'x' : '') + name(to(m)) + (promo(m) ? '=' + PL[promo(m)] : '');
        else {
          const o = this.moves().filter(q => q !== m && to(q) === to(m) && this.b[from(q)] === this.b[from(m)]); let d = '';
          if (o.length) { const n = name(from(m)); d = !o.some(q => (from(q) & 7) === (from(m) & 7)) ? n[0] : !o.some(q => from(q) >> 4 === from(m) >> 4) ? n[1] : n; }
          s = PL[y] + d + (x ? 'x' : '') + name(to(m));
        }
      }
      this.make(m); const c = this.check(), e = c && !this.moves().length; this.undo();
      return s + (e ? '#' : c ? '+' : '');
    }
    find(u) { return this.moves().find(m => uci(m) === u); }
  }

  // ---------- wyszukiwanie ----------
  const INF = 32000, MATE = 30000, TS = 1 << 19;
  let TT;
  const tt = () => TT || (TT = { k: new Int32Array(TS), l: new Int32Array(TS), m: new Int32Array(TS), s: new Int16Array(TS), d: new Int8Array(TS), f: new Uint8Array(TS) });

  function evaluate(p) {
    const b = p.b; let s = 0, ph = 0, np = [0, 0], bb = [0, 0], mat = [0, 0];
    const pf = [0, 0]; // kolumny z pionami
    for (let q = 0; q < 120; q++) { if (q & 136) { q += 7; continue; } const x = b[q]; if ((x & 7) === P) pf[x >> 3] |= 1 << (q & 7); }
    for (let q = 0; q < 120; q++) {
      if (q & 136) { q += 7; continue; }
      const x = b[q]; if (!x) continue;
      const c = x >> 3, y = x & 7, g = c ? -1 : 1; let v = T[x][q];
      mat[c] += VAL[y];
      if (y === P) {
        np[c]++;
        let ok = true; const d = c ? -16 : 16;
        for (let r = q + d; !(r & 136) && ok; r += d) for (let j = -1; j < 2; j++) if (!(r + j & 136) && b[r + j] === (P | c * 8 ^ 8)) { ok = false; break; }
        if (ok) v += PASS[c ? 7 - (q >> 4) : q >> 4];
        const fl = q & 7; if (!(pf[c] & ((fl ? 1 << fl - 1 : 0) | 1 << fl + 1))) v -= 12;
      } else if (y === B) { bb[c]++; ph++; let mo = 0; for (let i = 0; i < 4; i++) for (let r = q + DB[i]; !(r & 136); r += DB[i]) { mo++; if (b[r]) break; } v += mo * 3; }
      else if (y === N) ph++;
      else if (y === R) { ph += 2; if (!(pf[c] >> (q & 7) & 1)) v += pf[c ^ 1] >> (q & 7) & 1 ? 12 : 24; }
      else if (y === Q) ph += 4;
      s += g * v;
    }
    if (bb[0] > 1) s += 35; if (bb[1] > 1) s -= 35;
    const e = 24 - Math.min(24, ph);
    for (let c = 0; c < 2; c++) {
      const g = c ? -1 : 1, k = p.k[c];
      s += g * Math.round((TK[c][k] - T[K | c * 8][k]) * e / 24);
      if (ph > 8) { const d = c ? -16 : 16; let sh = 0; for (let j = -1; j < 2; j++) { const r = k + d + j; if (!(r & 136) && b[r] === (P | c * 8)) sh += 10; } s += g * sh; }
    }
    // wygrana końcówka: spychaj króla do rogu
    const w = mat[0] > mat[1] ? 0 : 1, o = w ^ 1;
    if (mat[w] - mat[o] >= 400 && np[o] === 0 && mat[o] < 400) {
      const k = p.k[o], a = p.k[w], f = k & 7, r = k >> 4;
      const edge = Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4), dist = Math.abs((a & 7) - f) + Math.abs((a >> 4) - r);
      s += (w ? -1 : 1) * (edge * 18 + (14 - dist) * 8);
    }
    if (!np[0] && !np[1] && p.bare()) return 0;
    if (p.h > 20) s = Math.trunc(s * (120 - p.h) / 100);
    return (p.t ? -s : s) + 8;
  }

  let nodes, stop, tEnd, KIL, HIS;
  const order = (p, ms, h, ply) => {
    const b = p.b, n = ms.length, sc = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const m = ms[i], x = b[to(m)] & 7;
      sc[i] = m === h ? 1e9 : x ? 1e7 + VAL[x] * 10 - VAL[b[from(m)] & 7] : promo(m) ? 9e6 + VAL[promo(m)] : flag(m) === 2 ? 1e7 : m === KIL[ply * 2] ? 8e6 : m === KIL[ply * 2 + 1] ? 7e6 : HIS[b[from(m)] * 128 + to(m)];
    }
    return sc;
  };
  const pick = (ms, sc, i) => { let j = i; for (let q = i + 1; q < ms.length; q++) if (sc[q] > sc[j]) j = q; if (j !== i) { const a = ms[i]; ms[i] = ms[j]; ms[j] = a; const c = sc[i]; sc[i] = sc[j]; sc[j] = c; } return ms[i]; };

  function qs(p, a, z, ply) {
    if (!(++nodes & 1023) && Date.now() > tEnd) stop = true; if (stop) return 0;
    const inC = ply < 40 && p.check(); let best = -INF;
    if (!inC) { best = evaluate(p); if (best >= z || ply > 60) return best; if (best > a) a = best; }
    const ms = p.pseudo(!inC), sc = order(p, ms, 0, 0); let any = false;
    for (let i = 0; i < ms.length; i++) {
      const m = pick(ms, sc, i);
      if (!inC && best + VAL[p.b[to(m)] & 7] + (promo(m) ? 800 : 0) + 200 < a) { if (flag(m) !== 2) continue; }
      if (!p.make(m)) { p.undo(); continue; }
      any = true; const s = -qs(p, -z, -a, ply + 1); p.undo(); if (stop) return 0;
      if (s > best) { best = s; if (s > a) a = s; if (a >= z) break; }
    }
    return inC && !any ? ply - MATE : best;
  }

  function ab(p, d, a, z, ply, nul) {
    if (!(++nodes & 1023) && Date.now() > tEnd) stop = true; if (stop) return 0;
    if (p.h >= 100 || p.reps() > 1 || (p.h > 4 && p.bare())) return 0;
    a = Math.max(a, ply - MATE); z = Math.min(z, MATE - ply - 1); if (a >= z) return a;
    const inC = p.check(); if (inC) d++;
    if (d <= 0 || ply > 60) return qs(p, a, z, ply);
    const t = tt(), i = p.h1 & TS - 1, pv = z - a > 1; let hm = 0;
    if (t.k[i] === p.h1 && t.l[i] === p.h2) {
      hm = t.m[i];
      if (!pv && t.d[i] >= d) { let s = t.s[i]; if (s > MATE - 200) s -= ply; else if (s < 200 - MATE) s += ply; const f = t.f[i]; if (f === 1 || (f === 2 && s >= z) || (f === 3 && s <= a)) return s; }
    }
    const ev = inC ? 0 : evaluate(p);
    if (!pv && !inC && d < 4 && Math.abs(z) < 20000 && ev - 110 * d >= z) return ev;
    if (nul && !pv && !inC && d > 2 && ev >= z) {
      let big = false; for (let s = 0; s < 120 && !big; s++) if (!(s & 136)) { const x = p.b[s]; if (x && (x & 8) === p.t && (x & 7) > P && (x & 7) < K) big = true; }
      if (big) { p.nullMove(); const s = -ab(p, d - 3 - (d > 6), -z, 1 - z, ply + 1, false); p.nullUndo(); if (stop) return 0; if (s >= z) return s > MATE - 200 ? z : s; }
    }
    const ms = p.pseudo(), sc = order(p, ms, hm, ply); let best = -INF, bm = 0, n = 0; const a0 = a;
    for (let j = 0; j < ms.length; j++) {
      const m = pick(ms, sc, j), quiet = !p.b[to(m)] && !promo(m) && flag(m) !== 2;
      if (!p.make(m)) { p.undo(); continue; }
      n++; let s;
      if (n === 1) s = -ab(p, d - 1, -z, -a, ply + 1, true);
      else {
        let r = 0; if (d > 2 && n > 3 && quiet && !inC) { r = n > 10 ? 2 : 1; if (d > 5 && n > 18) r++; if (pv && r) r--; }
        s = -ab(p, d - 1 - r, -a - 1, -a, ply + 1, true);
        if (s > a && r) s = -ab(p, d - 1, -a - 1, -a, ply + 1, true);
        if (s > a && s < z) s = -ab(p, d - 1, -z, -a, ply + 1, true);
      }
      p.undo(); if (stop) return 0;
      if (s > best) {
        best = s; bm = m; if (s > a) a = s;
        if (a >= z) { if (quiet) { if (KIL[ply * 2] !== m) { KIL[ply * 2 + 1] = KIL[ply * 2]; KIL[ply * 2] = m; } const q = p.b[from(m)] * 128 + to(m); HIS[q] = Math.min(6e6, HIS[q] + d * d); } break; }
      }
    }
    if (!n) return inC ? ply - MATE : 0;
    let ss = best; if (ss > MATE - 200) ss += ply; else if (ss < 200 - MATE) ss -= ply;
    t.k[i] = p.h1; t.l[i] = p.h2; t.m[i] = bm; t.s[i] = ss; t.d[i] = d; t.f[i] = best >= z ? 2 : best > a0 ? 1 : 3;
    return best;
  }

  // szukanie najlepszego ruchu; only = lista dozwolonych ruchów w korzeniu
  function search(p, { time = 500, depth = 30, only } = {}) {
    let root = (only || p.moves()).slice(); if (!root.length) return { move: 0, score: 0, depth: 0, pv: [] };
    nodes = 0; stop = false; KIL = new Int32Array(160); HIS = new Int32Array(2048); const t0 = Date.now();
    let res = { move: root[0], score: 0, depth: 0 };
    for (let d = 1; d <= depth; d++) {
      tEnd = d === 1 ? Infinity : t0 + time;
      let a = -INF, bm = 0;
      for (let i = 0; i < root.length; i++) {
        p.make(root[i]);
        let s = i ? -ab(p, d - 1, -a - 1, -a, 1, true) : -ab(p, d - 1, -INF, -a, 1, true);
        if (i && s > a && !stop) s = -ab(p, d - 1, -INF, -a, 1, true);
        p.undo(); if (stop) break;
        if (s > a) { a = s; bm = root[i]; }
      }
      if (bm) { res = { move: bm, score: a, depth: stop ? res.depth : d }; root = [bm, ...root.filter(m => m !== bm)]; }
      if (stop || Math.abs(a) > MATE - 2 * d - 1 || Date.now() - t0 > time * .6) break;
    }
    // główny wariant z tablicy
    const pv = [res.move]; p.make(res.move); let n = 1; const t = tt();
    while (n < 8) { const i = p.h1 & TS - 1; if (t.k[i] !== p.h1 || t.l[i] !== p.h2) break; const m = t.m[i]; if (!m || !p.moves().includes(m)) break; pv.push(m); p.make(m); n++; }
    while (n--) p.undo();
    res.pv = pv; res.nodes = nodes; return res;
  }
  // bilans wymiany na polu s dla strony na ruchu
  function see(p, s) {
    const x = VAL[p.b[s] & 7]; let bm = 0, bv = 1e9;
    for (const m of p.pseudo(true)) if (to(m) === s) { const v = VAL[p.b[from(m)] & 7] || 2000; if (v < bv && p.make(m) | (p.undo(), 0)) { bv = v; bm = m; } }
    if (!bm) return 0; p.make(bm); const r = Math.max(0, x - see(p, s)); p.undo(); return r;
  }
  const LV = [{ d: 1, n: 240, r: .22 }, { d: 1, n: 95, r: .06 }, { d: 2, n: 55, r: .02 }, { d: 3, n: 28, r: 0 }, { t: 450, d: 5 }, { t: 1500, d: 30 }];
  const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += Math.random(); return (s - 3) / .707; };
  function bot(p, lv, cap = 1e9) {
    const c = LV[lv], ms = p.moves(); if (c.t) return search(p, { time: Math.min(c.t, cap), depth: c.d });
    if (Math.random() < c.r) return { move: ms[Math.random() * ms.length | 0], score: 0 };
    nodes = 0; stop = false; tEnd = Infinity; KIL = new Int32Array(160); HIS = new Int32Array(2048);
    let best = -1e9, bm = ms[0];
    for (const m of ms) { p.make(m); const raw = -ab(p, c.d - 1, -INF, INF, 1, false); p.undo(); const s = raw > MATE - 10 ? 1e6 : raw + gauss() * c.n; if (s > best) { best = s; bm = m; } }
    return { move: bm, score: best };
  }
  function job(j) {
    const p = new Pos(j.fen); for (const m of j.line || []) p.make(m);
    if (j.k === 'bot') return bot(p, j.lv, j.cap);
    if (j.k === 'one') { const r = search(p, { time: j.time, depth: Math.max(2, j.depth), only: [j.move] }); return r; }
    const r = search(p, { time: j.time, depth: j.depth });
    if (j.second) { const rest = p.moves().filter(m => m !== r.move); if (rest.length) r.second = search(p, { time: j.time * .6, depth: Math.max(1, r.depth), only: rest }); }
    return r;
  }
  return { Pos, START, P, N, B, R, Q, K, VAL, MATE, from, to, promo, flag, name, sq, uci, search, see, bot, job, PL };
})();
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => postMessage({ id: e.data.id, r: Chess.job(e.data) });
if (typeof module !== 'undefined') module.exports = Chess;
