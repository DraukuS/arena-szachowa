// Analizator: czytanie PGN/FEN, Stockfish w tle i nauczyciel (dlaczego ruch jest dobry).
const Pgn = (() => {
  const { Pos, START, from, to, promo, name, uci } = Chess;
  const EN = { N: 'S', B: 'G', R: 'W', Q: 'H', K: 'K' }, TY = { S: 2, G: 3, W: 4, H: 5, K: 6 };
  // angielski lub polski zapis -> ruch
  function move(p, t) {
    t = t.replace(/[+#!?]/g, '').replace(/e\.?p\.?$/, '').replace(/0/g, 'O').replace(/[:×]/g, 'x');
    const ms = p.moves();
    if (/^O-?O(-?O)?$/i.test(t)) { const long = t.replace(/-/g, '').length === 3; return ms.find(m => Chess.flag(m) === 3 && (to(m) < from(m)) === long); }
    const u = ms.find(m => uci(m) === t.toLowerCase()); if (u) return u;
    const r = t.match(/^([KQRBNSGWH])?([a-h])?([1-8])?x?-?([a-h][1-8])(?:=?([QRBNSGWH]))?$/); if (!r) return 0;
    const ty = r[1] ? TY[EN[r[1]] || r[1]] : 1, pr = r[5] ? TY[EN[r[5]] || r[5]] : 0, z = Chess.sq(r[4]);
    const c = ms.filter(m => to(m) === z && (p.b[from(m)] & 7) === ty && (!r[2] || name(from(m))[0] === r[2]) && (!r[3] || name(from(m))[1] === r[3]) && (promo(m) || 0) === (pr || (promo(m) ? 5 : 0)));
    return c.length === 1 ? c[0] : 0;
  }
  function one(txt) {
    const tags = {}; txt = txt.replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, k, v) => { tags[k] = v.replace(/\\(.)/g, '$1').slice(0, 80); return ''; });
    txt = txt.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' '); for (let o; o !== txt;) { o = txt; txt = txt.replace(/\([^()]*\)/g, ' '); }
    const g = { tags, start: START, line: [], err: '' }; if (tags.FEN) g.start = new Pos(tags.FEN).fen(); const p = new Pos(g.start);
    for (let t of txt.replace(/\$\d+/g, ' ').replace(/\d+\s*\.(\.\.|…)?/g, ' ').replace(/[….]+/g, ' ').split(/\s+/)) {
      if (!t || /^[!?]+$/.test(t)) continue; if (/^(1-0|0-1|1\/2(-1\/2)?|½(-½)?|\*)$/.test(t)) { tags.Result ||= t; break; }
      const m = move(p, t); if (!m) { g.err = `Nie rozumiem ruchu „${t.slice(0, 12)}” po ${g.line.length} półruchach.`; break; } g.line.push(m); p.make(m);
    }
    return g;
  }
  function parse(txt) {
    txt = txt.replace(/\r/g, '').replace(/\u00a0/g, ' ').trim(); if (!txt) return [];
    if (/^([pnbrqkPNBRQK1-8]+\/){7}[pnbrqkPNBRQK1-8]+(\s|$)/.test(txt)) { const p = new Pos(txt.split(/\s+/).length < 2 ? txt + ' w - - 0 1' : txt); return [{ tags: {}, start: p.fen(), line: [], err: '' }]; }
    const parts = txt.split(/\n(?=\s*\[Event\s)/), out = []; for (const x of parts) if (x.trim()) { try { out.push(one(x)); } catch { out.push({ tags: {}, start: START, line: [], err: 'Pozycja FEN w tym zapisie jest nieprawidłowa.' }); } } return out;
  }
  return { parse };
})();

// Stockfish (osobny program, licencja GPLv3, plik sf-licencja.txt). Gdy się nie uruchomi, liczy silnik Areny.
const SF = (() => {
  let w = null, st, cur = null, chain = Promise.resolve();
  const M = Chess.MATE, conv = (k, v) => k === 'cp' ? Math.max(-9999, Math.min(9999, v)) : v > 0 ? M - (2 * v - 1) : -(M + 2 * v);
  const start = () => st ||= new Promise(r => {
    let done = false; const end = ok => { if (done) return; done = true; if (!ok) { try { w?.terminate(); } catch { /* */ } w = null; } r(ok); };
    try { w = new Worker('sf.js'); } catch { return end(false); }
    w.onerror = e => { e.preventDefault?.(); end(false); if (cur) { const c = cur; cur = null; w = null; c.r(null); } };
    w.onmessage = e => {
      const l = String(e.data?.data ?? e.data); if (l.startsWith('uciok')) { w.postMessage('setoption name Hash value 32'); end(true); return; } if (!cur) return;
      const m = l.match(/^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)(?! (?:lower|upper)bound).*? pv (.+)$/);
      if (m) cur.o[m[2] - 1] = { d: +m[1], score: conv(m[3], +m[4]), pv: m[5].split(' ') }; else if (l.startsWith('bestmove')) { const c = cur; cur = null; c.r(c.o.filter(Boolean)); }
    };
    w.postMessage('uci'); setTimeout(() => end(false), 15000);
  });
  // zwraca [{score, pv:[uci], d}] z perspektywy strony na ruchu
  function run(q, alive = () => true) {
    const go = async () => {
      if (!alive()) return null; const ok = await start(); if (!alive()) return null;
      if (ok && w) { const r = await new Promise(r => { cur = { o: [], r }; w.postMessage('setoption name MultiPV value ' + (q.pv || 1)); w.postMessage(`position fen ${q.fen}${q.moves.length ? ' moves ' + q.moves.join(' ') : ''}`); w.postMessage(`go depth ${q.depth} movetime ${q.time}`); }); if (r?.length) return r; }
      return q.alt();
    };
    return chain = chain.then(go, go);
  }
  return { start, run, stop: () => { if (cur && w) w.postMessage('stop'); }, get on() { return !!w; } };
})();

// Krótkie „dlaczego” dla najlepszego ruchu
const Why = (() => {
  const { from, to, flag, name, VAL, see, MATE } = Chess, ACC = ['', 'piona', 'skoczka', 'gońca', 'wieżę', 'hetmana', 'króla'];
  const mat = (p, c) => { let s = 0; for (let q = 0; q < 120; q++) if (!(q & 136) && p.b[q]) s += ((p.b[q] & 8) === c ? 1 : -1) * VAL[p.b[q] & 7]; return s; };
  const best = p => { let g = 0; for (let q = 0; q < 120; q++) if (!(q & 136) && p.b[q] && (p.b[q] & 8) !== p.t && (p.b[q] & 7) < 6) g = Math.max(g, see(p, q)); return g; };
  return (p, m, pv, score) => {
    if (score > 29000) { const n = Math.ceil((MATE - score) / 2); return n === 1 ? 'To mat.' : `Prowadzi do mata w ${n}.`; }
    const us = p.t, a = from(m), z = to(m), y = p.b[a] & 7, x = p.b[z] & 7, f = flag(m), n0 = p.n; let hang = [];
    if (!p.check()) { p.nullMove(); for (let q = 0; q < 120; q++) if (!(q & 136) && p.b[q] && (p.b[q] & 8) === us && (p.b[q] & 7) > 1 && (p.b[q] & 7) < 6 && see(p, q) >= 150) hang.push(q); p.nullUndo(); }
    const m0 = mat(p, us); p.make(m); const chk = p.check(), safe = see(p, z) < 100, saved = hang.find(q => q === a ? safe : see(p, q) < 100), moved = saved === a;
    p.t ^= 8; const aim = []; if (safe) for (const q of p.pseudo(true)) if (from(q) === z) { const v = p.b[to(q)] & 7; if (v === 6 || VAL[v] > VAL[y] || (v > 1 && see(p, to(q)) >= 150)) aim.push(v); } p.t ^= 8; p.undo();
    let gain = 0, k = 0; for (const q of pv.slice(0, 5)) { if (!p.moves().includes(q)) break; p.make(q); k++; } if (k) { gain = mat(p, us) - m0; gain += p.t === us ? best(p) : -best(p); } while (k--) p.undo();
    const pr = p.st[p.st.length - 1]; if (x && pr && pr.x && to(pr.m) === z) return `Odbija na ${name(z)}.`;
    if (aim.length > 1) { const s = [...new Set(aim)].sort((i, j) => j - i); return s.length > 1 ? `Atakuje naraz ${ACC[s[0]]} i ${ACC[s[1]]}.` : 'Atakuje dwie figury naraz.'; }
    if (x && gain >= 80) return `Zbija ${ACC[x]} na ${name(z)} i wychodzi na plus.`;
    if (saved !== undefined) return moved ? `Zabiera ${ACC[y]} z zagrożonego pola.` : `Broni ${ACC[p.b[saved] & 7]} na ${name(saved)}.`;
    if (gain >= 150) return 'Wygrywa materiał w kilku ruchach.';
    if (f === 3) return 'Zabezpiecza króla i włącza wieżę do gry.';
    if (x) { const d = VAL[x] - VAL[y]; return safe ? `Zbija ${ACC[x]} na ${name(z)}.` : Math.abs(d) > 60 ? `Oddaje ${ACC[y]} za ${ACC[x]}.` : `Wymienia ${ACC[y]} za ${ACC[x]}.`; }
    if (chk) return 'Daje szacha i narzuca odpowiedź.';
    if (n0 <= 14 && (y === 2 || y === 3) && a >> 4 === (us ? 7 : 0)) return `Wprowadza ${ACC[y]} do gry.`;
    if (n0 <= 12 && y === 1 && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(name(z))) return 'Walczy o centrum.';
    return '';
  };
})();
