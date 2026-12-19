// Tryby: partia z botem, zadania, szukanie pól, poligon efektów.
{
  const $ = i => document.getElementById(i), { Pos, START, from, to, promo, flag, name, uci, VAL } = Chess;
  const FIG = ['', 'pion', 'skoczek', 'goniec', 'wieża', 'hetman', 'król'], ACC = ['', 'piona', 'skoczka', 'gońca', 'wieżę', 'hetmana', 'króla'];
  const LV = [['Pachołek', 'pierwsze partie'], ['Strażnik', 'łatwy'], ['Giermek', 'średni'], ['Rycerz', 'wymagający'], ['Baron', 'trudny'], ['Władca', 'najtrudniejszy']];
  const rnd = a => a[Math.random() * a.length | 0], esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- zapis ----------
  const KEY = 'arena-szachowa-1';
  let db = { opt: { pow: calm ? 0 : 1, style: 'own', snd: true, coach: true, ev: true, lv: 1, pre: true, tc: 0 }, done: {}, miss: [], best: 0, kbest: 0, mode: 'gra', cat: 'm1', game: null };
  const take = d => { if (d && typeof d === 'object') db = { ...db, ...d, opt: { ...db.opt, ...d.opt } }; };
  try { take(JSON.parse(localStorage.getItem(KEY))); } catch { /* brak zapisu */ }
  const save = () => { db.game = { start: G.start, line: G.line, human: G.human, lv: G.lv, rates: G.rates, evs: G.evs, name: G.name, gone: G.gone, tc: G.tc, tm: G.tm, lost: G.lost }; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* bez zapisu */ } };

  // ---------- silnik w tle ----------
  const mkEng = () => {
    let w, id = 0; const q = new Map();
    const local = () => { w = null; for (const [i, e] of q) { q.delete(i); setTimeout(() => e.r(Chess.job({ ...e.j, time: Math.min(e.j.time || 300, 300) })), 30); } };
    try { w = new Worker('engine.js'); w.onmessage = e => { const x = q.get(e.data.id); q.delete(e.data.id); x?.r(e.data.r); }; w.onerror = e => { e.preventDefault?.(); local(); }; } catch { w = null; }
    return { call: j => new Promise(r => { if (w) { q.set(++id, { j, r }); w.postMessage({ ...j, id }); } else setTimeout(() => r(Chess.job({ ...j, time: Math.min(j.time || 300, 300) })), 30); }) };
  };
  const Eng = mkEng(), Bot = mkEng(); // trener i bot liczą osobno, żeby na siebie nie czekali

  // ---------- debiuty ----------
  const BOOK = [['Partia włoska', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3'], ['Obrona dwóch skoczków', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3'], ['Partia hiszpańska', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7'], ['Partia szkocka', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6'], ['Obrona rosyjska', 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4'], ['Obrona Philidora', 'e2e4 e7e5 g1f3 d7d6 d2d4'], ['Gambit królewski', 'e2e4 e7e5 f2f4 e5f4 g1f3'], ['Partia wiedeńska', 'e2e4 e7e5 b1c3 g8f6'], ['Obrona sycylijska', 'e2e4 c7c5'], ['Sycylijska, wariant Najdorfa', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'], ['Sycylijska, wariant smoczy', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6'], ['Obrona francuska', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6'], ['Francuska, wariant posunięciowy', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6'], ['Obrona Caro-Kann', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5'], ['Obrona skandynawska', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5'], ['Obrona Pirca', 'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6'], ['Obrona Alechina', 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6'], ['Gambit hetmański', 'd2d4 d7d5 c2c4'], ['Gambit hetmański odmówiony', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7'], ['Gambit hetmański przyjęty', 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3'], ['Obrona słowiańska', 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3'], ['Obrona królewsko-indyjska', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8'], ['Obrona Nimzowitscha', 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4'], ['Obrona hetmańsko-indyjska', 'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6'], ['Obrona Grünfelda', 'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5'], ['System londyński', 'd2d4 d7d5 c1f4 g8f6 e2e3'], ['Obrona holenderska', 'd2d4 f7f5'], ['Partia angielska', 'c2c4 e7e5 b1c3 g8f6'], ['Debiut Rétiego', 'g1f3 d7d5 c2c4']].map(([n, l]) => [n, l.split(' ')]);
  const inBook = u => BOOK.filter(([, l]) => u.length <= l.length && u.every((m, i) => l[i] === m));
  const bookName = u => { let b = '', k = 0; for (const [n, l] of BOOK) { let i = 0; while (i < l.length && i < u.length && l[i] === u[i]) i++; if (i === l.length && i > k) { b = n; k = i; } } return b; };

  // ---------- stan ----------
  const BAD = ['niedo', 'blad', 'kata'];
  let mode = 'gra', G, Z = {}, KP = { on: false }, busy = false, token = 0, pos; // pos = pozycja na planszy
  const win = s => s > 29000 ? 1 : s < -29000 ? 0 : 1 / (1 + Math.exp(-.00368208 * s));
  const coach = (ic, col, h, p = '') => { $('coach').innerHTML = `<div class="ic" style="background:${col}">${ic}</div><strong>${esc(h)}</strong>${p ? `<p>${esc(p)}</p>` : ''}`; };
  const say = (h, p) => coach('T', '#63d8c5', h, p);
  const line = n => { const p = new Pos(G.start); for (const m of G.line.slice(0, n)) p.make(m); return p; };
  const attackers = p => { const k = p.k[p.t >> 3]; p.t ^= 8; const o = [...new Set(p.pseudo(true).filter(m => to(m) === k).map(from))]; p.t ^= 8; return o; };

  function rows() {
    const p = pos, cnt = c => { const o = [0, 0, 0, 0, 0, 0, 0]; for (let s = 0; s < 120; s++) if (!(s & 136) && p.b[s] && (p.b[s] & 8) === c) o[p.b[s] & 7]++; return o; };
    const a = cnt(0), b = cnt(8), v = [0, 1, 3, 3, 5, 9, 0], sum = x => x.reduce((s, n, i) => s + n * v[i], 0), dif = sum(a) - sum(b), full = [0, 8, 2, 2, 2, 1, 0];
    const cap = c => { if (!(mode === 'gra' && G.start === START) && !(mode === 'ana' && A.start === START)) return ''; const o = c ? a : b; let h = ''; for (let i = 5; i > 0; i--) for (let k = o[i]; k < full[i]; k++) h += `<img src="${Art.img(i | c ^ 8)}" alt="">`; return h; };
    for (const [id, c] of [['r-top', FX.flip ? 0 : 8], ['r-bot', FX.flip ? 8 : 0]]) {
      const me = mode === 'gra' ? c === G.human : c === (Z.side ?? 0), d = c ? -dif : dif;
      if (mode === 'ana' && A.line) { const n = c ? 'Black' : 'White', e = A.tags[n + 'Elo'], q = !A.run && A.line.length ? aAcc(c) : null; $(id).children[0].textContent = (A.tags[n] || (c ? "Czarne" : "Białe")).replace(/^(.{24}).{2,}$/, "$1…"); $(id).children[1].textContent = [e && e !== '?' ? e : '', q !== null ? q + '%' : ''].filter(Boolean).join(', '); $(id).children[2].innerHTML = cap(c) + (d > 0 ? `<span>+${d}</span>` : ''); continue; }
      $(id).children[0].textContent = mode === 'gra' ? (me ? 'Ty' : LV[G.lv][0]) : c ? 'Czarne' : 'Białe'; $(id).children[1].textContent = mode === 'gra' ? (c ? 'czarne' : 'białe') : '';
      $(id).children[2].innerHTML = cap(c) + (d > 0 && mode === 'gra' ? `<span>+${d}</span>` : '');
    }
  }
  function evalBar(s) { // s z perspektywy białych
    const on = (mode === 'gra' && db.opt.ev) || mode === 'ana'; $('eval').style.visibility = on ? '' : 'hidden'; if (!on) return; const w = s === undefined ? .5 : win(s);
    $('eval').firstChild.style.transform = `scaleX(${Math.max(.03, Math.min(.97, w))})`;
    $('eval').setAttribute('aria-label', s === undefined ? 'Ocena pozycji' : Math.abs(s) > 29000 ? `Mat dla ${s > 0 ? 'białych' : 'czarnych'}` : `Ocena ${(s / 100).toFixed(1).replace('.', ',')}`);
  }

  // ---------- partia ----------
  function listHtml(start, ln, rates, cur, out = []) { let h = ''; const p = new Pos(start); ln.forEach((m, i) => { const s = p.san(m), r = FX.RATE[rates[i]]; out.push(s); if (!p.t || !i) h += `${i ? '</div>' : ''}<div><span>${p.n}.${p.t ? '..' : ''}</span>`; h += `<button data-i="${i + 1}" class="${cur === i + 1 ? 'on' : ''}">${s}${r ? `<em style="color:${r.c}">${r.g}</em>` : ''}</button>`; p.make(m); }); return h && h + '</div>'; }
  function moveList() {
    G.san = []; const h = listHtml(G.start, G.line, G.rates, G.view, G.san);
    $('mv').innerHTML = h || '<p>Zrób pierwszy ruch. Tu pojawi się zapis z ocenami.</p>'; const on = $('mv').querySelector('.on'); if (on) $('mv').scrollTop = on.offsetTop - $('mv').offsetTop - 70;
    $('g-open').textContent = G.start === START && bookName(G.line.map(uci)) || 'Przebieg partii';
    $('g-prev').disabled = !G.view; $('g-next').disabled = G.view >= G.line.length; $('g-undo').disabled = !G.line.length || (G.human && G.line.length < 2 && G.start === START);
    $('g-hint').disabled = $('g-plan').disabled = !!G.over || G.view < G.line.length; if (PL) planUi();
  }
  function refresh() { rows(); moveList(); evalBar(G.evs[G.view]); }
  const fresh = (o = {}) => ({ start: START, line: [], human: 0, lv: 1, rates: [], evs: [], view: 0, over: '', san: [], ...o });
  async function startGame(o, drop = true) {
    token++; clkStop(); G = fresh(o); G.view = G.line.length; pos = line(G.view); busy = false; PL = null; Q = []; planUi(); FX.flip = G.human === 8; FX.st.coords = true;
    const l = G.line[G.line.length - 1]; FX.set(pos, { drop: drop && !G.line.length, last: l ? [from(l), to(l)] : null }); G.over = pos.status(); if (!G.over && G.tc) { G.tm ||= [G.tc[0] * 1000, G.tc[0] * 1000]; if (Math.min(...G.tm) <= 0) { G.over = 'czas'; G.lost = G.tm[0] <= 0 ? 0 : 8; } } $('g-rep').hidden = true; refresh(); preUi(); save();
    if (G.over) { report(); return; }
    if (G.line.length) say('Partia wczytana', pos.t === G.human ? 'Twój ruch.' : 'Ruch przeciwnika.'); else say(`Gra ${LV[G.lv][0]}`, G.human ? 'Grasz czarnymi. Przeciwnik zaczyna.' : 'Grasz białymi. Dotknij figury albo ją przeciągnij.');
    if (pos.t !== G.human) { const t = token; await new Promise(r => setTimeout(r, drop && !calm ? 1100 : 200)); if (t === token) botTurn(); } else { prep(); clkRun(G.human); }
  }
  function prep() { const t = token; G.pre = Eng.call({ k: 'an', fen: G.start, line: G.line.slice(), time: 550, depth: 14, second: db.opt.coach }); G.pre.then(r => { if (t !== token) return; G.evs[G.line.length] = pos.t ? -r.score : r.score; if (G.view === G.line.length && mode === 'gra') evalBar(G.evs[G.view]); }); }
  async function play(m, o = {}) { // animacja + wykonanie; zwraca status
    const t = token; await FX.move(pos, m, o); if (t !== token) return null; pos.make(m); const s = pos.status();
    if (s !== 'mat' && pos.check()) FX.check(pos.k[pos.t >> 3], attackers(pos)); return s;
  }
  function explain(p, m, pre, aft, cat) { // tekst dla słabego ruchu; cat = zwróć też rodzaj błędu
    const b = p.san(pre.move), reply = aft.pv?.[1]; let w = '', c = 'po';
    if (pre.score > 29000 && aft.score < 29000) { w = `Był mat w ${Math.ceil((Chess.MATE - pre.score) / 2)}: ${b}.`; c = 'mz'; return cat ? { w, c } : w; }
    if (aft.score < -29000 && pre.score > -29000) { w = `Teraz przeciwnik ma mata w ${Math.ceil((Chess.MATE + aft.score) / 2)}. `; c = 'mp'; }
    else if (reply) { p.make(m); const x = p.b[to(reply)]; if (x && (x & 7) > 1 && Chess.see(p, to(reply)) >= 150) { w = `Przeciwnik może zbić ${ACC[x & 7]} na ${name(to(reply))}. `; c = 'hg'; } p.undo(); }
    if (!w) { const x = p.b[to(pre.move)]; if (x && m !== pre.move && Chess.see(p, to(pre.move)) >= 100) { w = `Można było zbić ${ACC[x & 7]} na ${name(to(pre.move))}. `; c = 'ms'; } }
    const y = c === 'ms' ? '' : Why(p, pre.move, pre.pv || [pre.move], pre.score); w += `Lepsze było ${b}.${y ? ' ' + y : ''}`; return cat ? { w, c } : w;
  }
  // ocena ruchu: bm = ruch silnika, s = ocena przed, after = po ruchu, sec = drugi ruch (null: jedyny legalny)
  function classify(p, m, bm, s, after, sec, book) {
    const a = win(s), b = win(after), loss = Math.max(0, a - b), c2 = sec === null ? null : win(sec), cap = p.b[to(m)] ? VAL[p.b[to(m)] & 7] : 0; let sac = false, k;
    p.make(m); for (let q = 0; q < 120 && !sac; q++) if (!(q & 136) && p.b[q] && (p.b[q] & 8) !== p.t && (p.b[q] & 7) > 1 && (p.b[q] & 7) < 6) sac = Chess.see(p, q) - cap >= 180; p.undo();
    const back = cap && p.st.length && to(p.st[p.st.length - 1].m) === to(m);
    if (c2 === null) k = 'wymu'; else if (book && loss < .1) k = 'ksia'; else if (m === bm && sac && b > .5 && c2 < .93 && a - c2 > .04) k = 'geni'; else if (m === bm && a - c2 > .16 && !back) k = 'swie';
    else if (m === bm || loss < .008) k = 'best'; else if (loss < .05) k = 'dobr'; else if (loss < .1) k = 'niedo'; else if (loss < .2) k = 'blad'; else k = 'kata'; return { k, loss };
  }
  async function rate(p, m, pre, n, wasBook) {
    let aft; if (m === pre.move) aft = { score: pre.score, pv: pre.pv }; else if (pre.second?.move === m) aft = pre.second; else aft = await Eng.call({ k: 'one', fen: G.start, line: G.line.slice(0, n), move: m, time: 450, depth: pre.depth });
    const { k, loss } = classify(p, m, pre.move, pre.score, aft.score, pre.second ? pre.second.score : null, wasBook);
    return { k, loss, aft };
  }
  // ocena ruchu gracza przez trenera; quiet = partia toczy się dalej bez czekania
  async function judge(m, n, before, pre, book, s, quiet) {
    const t = token, pr = await pre; if (t !== token || !pr) return; let r = await rate(before, m, pr, n, book); if (t !== token) return; if (s === 'mat' && r.k !== 'geni') r = { ...r, k: 'best', loss: 0 };
    G.rates[n] = r.k; (G.gone ||= [])[n] = r.loss; const q = FX.RATE[r.k], bad = BAD.includes(r.k), here = G.line.length === n + 1; if (s !== 'mat' && here) FX.badge(to(m), r.k);
    const txt = { geni: 'Poświęcenie, które działa. Nic innego nie było tak mocne.', swie: 'Jedyny ruch, który trzyma przewagę.', best: m === pr.move ? 'Silnik zagrałby tak samo.' : `Równie dobry jak ${before.san(pr.move)}, który wybrał silnik.`, dobr: `Solidnie. Silnik wolał ${before.san(pr.move)}.`, ksia: bookName(G.line.map(uci)) || 'Znany ruch debiutowy.', wymu: 'To był jedyny legalny ruch.' };
    if (!PL && !G.over) coach(q.g, q.c, `${q.n}: ${before.san(m)}`, bad ? explain(before, m, pr, r.aft) : txt[r.k]);
    if (r.k === 'blad' || r.k === 'kata') { const f = before.fen(); if (!db.miss.some(x => x.f === f)) { db.miss.unshift({ k: 'my', f, s: [uci(pr.move)], bad: uci(m) }); db.miss.length = Math.min(40, db.miss.length); } }
    if (quiet) { moveList(); save(); if (G.over) report(); } else if (['geni', 'kata'].includes(r.k) && s !== 'mat') await FX.wait(650);
  }
  async function human(m, drag) {
    clkStop(true); busy = true; const t = token, n = G.line.length, before = line(n), pre = G.pre, book = G.start === START && inBook([...G.line.map(uci), uci(m)]).length > 0;
    G.line.push(m); G.view = n + 1; const s = await play(m, { drag }); if (t !== token) return;
    if (db.opt.coach && pre) { const j = judge(m, n, before, pre, book, s, !!G.tc); if (!G.tc) { await j; if (t !== token) return; } }
    G.evs[n + 1] ??= G.evs[n]; refresh(); save(); if (s) return finish(s); botTurn();
  }
  async function botTurn() {
    busy = true; clkRun(G.human ^ 8); const t = token, t0 = Date.now(), p = line(G.line.length), left = G.tc ? G.tm[G.human ? 0 : 1] : 1e9; let m = 0; const u = G.line.map(uci), bk = G.start === START && G.lv > 0 ? inBook(u).filter(([, l]) => l.length > u.length) : [];
    if (bk.length && Math.random() < .92) m = p.find(rnd(bk)[1][u.length]) || 0; const kn = !!m;
    if (!m) m = (await Bot.call({ k: 'bot', fen: G.start, line: G.line.slice(), lv: G.lv, cap: Math.max(60, left / 25) })).move;
    // przy zegarze bot zastanawia się jak człowiek, dzięki temu jest czas na premove
    const think = !G.tc ? 480 : Math.max(250, Math.min(left / 18, G.tc[0] * 12, 6000) * (kn ? .35 : .35 + Math.random()));
    if (t !== token) return; const w = think - (Date.now() - t0); if (w > 0) await new Promise(r => setTimeout(r, w)); if (t !== token) return; clkStop(true);
    const keep = FX.st.sel; G.line.push(m); G.view = G.line.length; const s = await play(m); if (t !== token) return; refresh(); save(); if (s) return finish(s); busy = false; prep(); clkRun(G.human);
    if (fire()) return; if (keep >= 0 && own(keep)) select(keep);
  }

  // ---------- zegar ----------
  let clkOn = null, clkT = 0, clkBeep = 0;
  const cIx = c => c ? 1 : 0, cFmt = ms => { ms = Math.max(0, ms); const s = ms < 10000 ? Math.floor(ms / 100) / 10 : Math.ceil(ms / 1000); return ms < 10000 ? `0:0${s.toFixed(1).replace('.', ',')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const clkLeft = c => G.tm[cIx(c)] - (clkOn === c ? Date.now() - clkT : 0);
  function clkRun(c) { if (!G.tc || G.over || G.line.length < 2) return clkUi(); clkOn = c; clkT = Date.now(); clkUi(); } // startuje po pierwszym ruchu obu stron
  function clkStop(inc) { if (clkOn !== null && G?.tc) { G.tm[cIx(clkOn)] = Math.max(0, clkLeft(clkOn)) + (inc ? G.tc[1] * 1000 : 0); } clkOn = null; if (G) clkUi(); }
  function clkUi() { for (const [id, c] of [['r-top', FX.flip ? 0 : 8], ['r-bot', FX.flip ? 8 : 0]]) { const e = $(id).children[3], on = mode === 'gra' && !!G?.tc && !!G.tm; e.hidden = !on; if (!on) continue; const l = clkLeft(c); e.textContent = cFmt(l); e.className = 'clk' + (clkOn === c ? ' on' : '') + (l < 20000 && l < G.tc[0] * 300 ? ' low' : ''); } }
  setInterval(() => { if (clkOn === null || mode !== 'gra') return; const l = clkLeft(clkOn); clkUi(); if (clkOn === G.human && l < 10000 && Math.ceil(l / 1000) !== clkBeep) { clkBeep = Math.ceil(l / 1000); Snd.play('pick'); } if (l <= 0) { G.lost = clkOn; G.tm[cIx(clkOn)] = 0; clkOn = null; token++; clkUi(); planEnd(true); const b = line(G.line.length), w = G.lost ^ 8; let n = 0; for (let q = 0; q < 120; q++) if (!(q & 136) && b.b[q] && (b.b[q] & 8) === w) n++; pos = b; FX.set(pos, { keep: true, last: FX.st.last }); G.view = G.line.length; finish(n === 1 ? 'material' : 'czas'); } }, 100);
  document.addEventListener('visibilitychange', () => { if (mode !== 'gra' || !G?.tc || G.over) return; if (document.hidden) { G.hold = clkOn; clkStop(); save(); } else if (G.hold !== null && G.hold !== undefined) { clkRun(G.hold); G.hold = null; } });

  // ---------- premove ----------
  let Q = [], PL = null; // Q: kolejka {a, z, p, pr, if}, PL: otwarty plan
  const waiting = () => mode === 'gra' && db.opt.pre && !PL && !G.over && G.view === G.line.length && (busy || pos.t !== G.human);
  function vb() { const b = line(G.line.length).b, o = {}; for (const q of Q) { b[q.z] = b[q.a]; b[q.a] = 0; o[q.z] = o[q.a] ?? q.a; delete o[q.a]; } return { b, o }; }
  function reach(s) { // pola osiągalne bez patrzenia na inne figury, bo plansza jeszcze się zmieni
    const b = vb().b, y = b[s] & 7, c = G.human, o = [], f = s & 7, r = s >> 4, add = (i, j) => { if (i >= 0 && i < 8 && j >= 0 && j < 8 && (i !== f || j !== r)) o.push(s | j * 16 + i << 7); }, d = c ? -1 : 1;
    if (y === 1) { add(f, r + d); if (r === (c ? 6 : 1)) add(f, r + 2 * d); add(f - 1, r + d); add(f + 1, r + d); } if (y === 2) for (const [i, j] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) add(f + i, r + j);
    for (let k = 1; k < 8; k++) { if (y === 3 || y === 5) { add(f + k, r + k); add(f - k, r + k); add(f + k, r - k); add(f - k, r - k); } if (y === 4 || y === 5) { add(f + k, r); add(f - k, r); add(f, r + k); add(f, r - k); } }
    if (y === 6) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) add(f + i, r + j); if (f === 4 && r === (c ? 7 : 0)) { const k = line(G.line.length).c; if (k & (c ? 4 : 1)) add(6, r); if (k & (c ? 8 : 2)) add(2, r); } } return o;
  }
  function preUi() { FX.st.pre = Q.map(q => ({ a: q.a, z: q.z, p: q.p })); const e = $('g-pre'); e.hidden = !Q.length; e.style.display = Q.length ? 'flex' : 'none'; if (Q.length) e.firstElementChild.textContent = 'Zaplanowane: ' + Q.map(q => `${Chess.PL[q.p & 7]}${name(q.a)}–${name(q.z)}${q.if ? ` (po ${q.san})` : ''}`).join(', '); FX.touch(); }
  function preDrop() { if (!Q.length) return; Q = []; preUi(); }
  function preSel(s) { FX.st.sel = s; FX.st.dots = reach(s); FX.st.predots = true; Snd.play('pick'); FX.touch(); }
  function preAdd(a, z) { const p = vb().b[a]; if (!p) return; Q.push({ a, z, p }); FX.st.sel = -1; FX.st.dots = []; FX.st.predots = false; Snd.play('step'); preUi(); }
  const preOwn = s => { const p = s >= 0 && vb().b[s]; return !!p && (p & 8) === G.human; };
  function preTap(s) { if (FX.st.sel >= 0 && s !== FX.st.sel && FX.st.dots.some(m => to(m) === s)) return preAdd(FX.st.sel, s); if (preOwn(s) && s !== FX.st.sel) return preSel(s); if (FX.st.sel < 0) preDrop(); FX.st.sel = -1; FX.st.dots = []; FX.st.predots = false; FX.touch(); }
  function fire() { // pierwszy zaplanowany ruch po odpowiedzi przeciwnika
    if (!Q.length) return false; const q = Q.shift(), last = uci(G.line[G.line.length - 1]), ms = pos.moves(q.a).filter(m => to(m) === q.z), m = ms.find(m => !promo(m) || promo(m) === (q.pr || 5));
    if ((q.if && q.if !== last) || !m) { Q = []; preUi(); FX.wait(120).then(() => say('Plan odwołany', q.if && q.if !== last ? `Przeciwnik zagrał inaczej niż w planie: ${G.san[G.san.length - 1]}.` : 'Zaplanowany ruch nie jest już możliwy.')); return false; }
    FX.st.sel = -1; preUi(); human(m); return true;
  }

  // ---------- planowanie wariantu ----------
  function planUi() { const on = !!PL; $('p-btn').hidden = !on; $('p-btn').style.display = on ? '' : 'none'; $('g-btn').style.display = on ? 'none' : ''; if (on) { $('p-play').disabled = $('p-chk').disabled = $('p-undo').disabled = !PL.length; $('g-prev').disabled = $('g-next').disabled = true; } }
  const planTxt = () => { const p = line(G.line.length); return sanLine(p, PL); };
  function planStart() { if (!mine() || PL) return; PL = []; FX.clear(); FX.set(pos, { keep: true, last: FX.st.last }); planUi(); say('Planowanie', 'Ruszaj figurami obu stron i ułóż wariant. Nic jeszcze nie jest zagrane.' + (G.tc ? ' Zegar dalej idzie.' : '')); }
  async function planMove(m, drag) { busy = true; const t = token; PL.push(m); const s = await play(m, { drag }); if (t !== token) return; busy = false; planUi(); coach('P', '#ff9d4d', 'Twój plan', planTxt() + (s === 'mat' ? '. To mat.' : '')); }
  function planBack() { if (!PL?.length || busy) return; PL.pop(); pos = line(G.line.length); for (const m of PL) pos.make(m); const l = PL[PL.length - 1] || G.line[G.line.length - 1]; FX.set(pos, { keep: true, last: l ? [from(l), to(l)] : null }); planUi(); if (PL.length) coach('P', '#ff9d4d', 'Twój plan', planTxt()); else say('Planowanie', 'Zacznij wariant od swojego ruchu.'); }
  function planEnd(quiet) { if (!PL) return; PL = null; busy = false; if (quiet) { planUi(); return; } token++; pos = line(G.line.length); const l = G.line[G.line.length - 1]; FX.set(pos, { keep: true, last: l ? [from(l), to(l)] : null }); planUi(); refresh(); say('Plan zamknięty', 'Wracasz do partii. Twój ruch.'); prep(); }
  async function planCheck() {
    if (!PL?.length || busy) return; const t = token, v = PL.slice(), s = pos.status(), n = v.length; coach('…', '#63d8c5', 'Sprawdzam plan', planTxt()); const base = await G.pre, r = s ? { score: s === 'mat' ? -Chess.MATE : 0, pv: [] } : await Eng.call({ k: 'an', fen: G.start, line: [...G.line, ...v], time: 900, depth: 16 }); if (t !== token || !PL || PL.length !== n) return;
    const a = base ? win(base.score) : .5, e = n % 2 ? win(-r.score) : win(r.score), sc = n % 2 ? -r.score : r.score, d = e - a, p = line(G.line.length); if (r.pv?.[0]) { const m = r.pv[0]; FX.st.arrows = [{ a: from(m), z: to(m), col: pos.t === G.human ? '#8be06f' : '#ff7a6a' }]; FX.touch(); }
    coach(d > -.04 ? '✓' : d > -.12 ? '?!' : '?', d > -.04 ? '#8be06f' : d > -.12 ? '#ffdc5c' : '#ff7a6a', d > -.04 ? 'Plan jest dobry' : d > -.12 ? 'Plan trochę oddaje' : 'Plan ma dziurę', `Ocena dla Ciebie po wariancie: ${fmt(sc)}.${r.pv?.[0] ? ` ${pos.t === G.human ? 'Dalej najlepsze jest' : 'Uważaj na'} ${pos.san(r.pv[0])}.` : ''}${d <= -.04 && base ? ` Na start silnik woli ${p.san(base.move)}.` : ''}`);
  }
  function planPlay() { // pierwszy ruch od razu, reszta jako premove, jeśli przeciwnik zagra według planu
    if (!PL?.length || busy) return; const v = PL, p = line(G.line.length), q = []; p.make(v[0]); for (let i = 1; i + 1 < v.length; i += 2) { const sn = p.san(v[i]), u = uci(v[i]); p.make(v[i]); q.push({ a: from(v[i + 1]), z: to(v[i + 1]), p: p.b[from(v[i + 1])], pr: promo(v[i + 1]), if: u, san: sn }); p.make(v[i + 1]); }
    PL = null; busy = false; pos = line(G.line.length); const l = G.line[G.line.length - 1]; FX.set(pos, { keep: true, last: l ? [from(l), to(l)] : null }); planUi(); refresh(); Q = q; preUi(); human(v[0]);
  }
  $('g-plan').onclick = planStart; $('p-end').onclick = () => planEnd(); $('p-undo').onclick = planBack; $('p-chk').onclick = planCheck; $('p-play').onclick = planPlay; $('g-prex').onclick = preDrop;

  const ENDS = { czas: 'Koniec czasu', pat: 'Pat', material: 'Za mało figur do mata', 50: 'Reguła 50 ruchów', powt: 'Trzykrotne powtórzenie pozycji' };
  const won = () => G.over === 'mat' ? line(G.line.length).t !== G.human : G.over === 'czas' && G.lost !== G.human;
  async function finish(s) {
    clkStop(); preDrop(); busy = true; const t = token; G.over = s; const w = won(); if (s !== 'czas') G.evs[G.line.length] = s === 'mat' ? (pos.t ? 30000 : -30000) : 0; evalBar(G.evs[G.line.length]);
    if (s === 'mat') await FX.mate(pos.k[pos.t >> 3], attackers(pos), w); else if (s === 'czas') { FX.stamp('Czas!', w ? '#8ffbe8' : '#ff7a5e', { m: 1.8, s: .3 }); Snd.play(w ? 'genialny' : 'zle'); if (w) FX.confetti(); } else FX.stamp('Remis', '#f3e6c6', { m: 1.8 }); if (t !== token) return; busy = false; report(); refresh(); save();
  }
  function report() {
    const w = won(), hard = G.over === 'mat' || G.over === 'czas', nm = G.over === 'mat' ? 'Mat.' : 'Koniec czasu.'; coach(w ? 'W' : hard ? 'P' : '=', w ? '#8be06f' : hard ? '#ff5548' : '#b9c7c8', hard ? `${nm} ${w ? 'Wygrana!' : 'Przegrana'}` : 'Remis', hard ? 'Cofnij się strzałkami po partii i zobacz oceny.' : ENDS[G.over]);
    const cn = {}; let tot = 0, nn = 0; G.rates.forEach((k, i) => { if (!k) return; cn[k] = (cn[k] || 0) + 1; if (k !== 'ksia' && k !== 'wymu') { tot += Math.exp(-4 * (G.gone?.[i] || 0)); nn++; } });
    const ks = Object.keys(FX.RATE).filter(k => cn[k]), mx = Math.max(1, ...Object.values(cn)), mis = (cn.blad || 0) + (cn.kata || 0);
    $('g-rep').innerHTML = (nn ? `<div class="two"><div><b>${Math.round(100 * tot / nn)}%</b>trafność ruchów</div><div><b>${mis}</b>do przećwiczenia</div></div><div class="rep" style="margin-top:10px">${ks.map(k => `<span>${FX.RATE[k].n}</span><u style="width:${cn[k] / mx * 100}%;background:${FX.RATE[k].c}"></u><b>${cn[k]}</b>`).join('')}</div>` : '') + `<div class="btns" style="margin-top:12px"><button id="g-re" class="hot">Rewanż</button><button id="g-ana">Pełna analiza</button>${mis ? '<button id="g-fix">Przećwicz błędy</button>' : ''}</div>`;
    $('g-rep').hidden = false; $('g-ana').onclick = () => { setMode('ana'); aArena(); }; $('g-re').onclick = () => startGame({ human: G.start === START ? G.human ^ 8 : G.human, lv: G.lv, start: G.start, tc: G.tc }); if ($('g-fix')) $('g-fix').onclick = () => { db.cat = 'my'; Z.i = 0; setMode('zad'); };
  }
  function view(n) { if ((busy && !G.over) || PL) return; n = Math.max(0, Math.min(G.line.length, n)); if (n === G.view) return; const fwd = n === G.view + 1; const m = G.line[n - 1]; G.view = n; token++; if (fwd) { const p = pos, t = token; FX.set(p); FX.move(p, m).then(() => { if (t === token && G.rates[n - 1]) FX.badge(to(m), G.rates[n - 1]); }); pos = line(n); } else { pos = line(n); FX.set(pos, { last: m ? [from(m), to(m)] : null }); if (G.rates[n - 1]) { FX.st.badge = { sq: to(m), k: G.rates[n - 1], s: 1 }; } } refresh(); if (n === G.line.length && !G.over && pos.t === G.human) prep(); }
  function undo() { let n = G.line.length - 1; if (n < 0) return; const p = line(n); if (p.t !== G.human) n--; if (n < 0) return; clkStop(); Q = []; token++; busy = false; G.over = ''; if (G.tc) G.tm = G.tm.map(x => Math.max(x, 5000)); G.line.length = n; G.rates.length = Math.min(G.rates.length, n); G.evs.length = Math.min(G.evs.length, n + 1); G.view = n; pos = line(n); const l = G.line[n - 1]; FX.set(pos, { keep: true, last: l ? [from(l), to(l)] : null }); $('g-rep').hidden = true; refresh(); save(); preUi(); say('Ruch cofnięty', 'Spróbuj inaczej.'); prep(); clkRun(G.human); }
  async function hint() { if (PL || busy || pos.t !== G.human) return; const t = token, r = await G.pre; if (t !== token || !r) return; const m = r.move; FX.clear(); if (!G.h || G.h !== m) { G.h = m; FX.st.mark = [[from(m), '#63f0d8']]; FX.touch(); say(`Rusz: ${FIG[pos.b[from(m)] & 7]} na ${name(from(m))}`, 'Dotknij Podpowiedź jeszcze raz, żeby zobaczyć pole.'); } else { FX.st.arrows = [{ a: from(m), z: to(m) }]; FX.touch(); say(`Najlepszy ruch: ${pos.san(m)}`); } }

  // ---------- analizator ----------
  const DEMO_PGN = '[Event "Partia w operze"]\n[Site "Paryż"]\n[Date "1858"]\n[White "Paul Morphy"]\n[Black "Książę Brunszwiku i hrabia Isouard"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';
  let A = {}, games = [];
  const fmt = s => Math.abs(s) > 29000 ? `${s < 0 ? '−' : ''}M${Math.ceil((Chess.MATE - Math.abs(s)) / 2)}` : `${s >= 5 ? '+' : s <= -5 ? '−' : ''}${(Math.abs(s) / 100).toFixed(1).replace('.', ',')}`;
  const aLine = n => { const p = new Pos(A.start); for (const m of A.line.slice(0, n)) p.make(m); return p; };
  const aPos = () => { const p = aLine(A.i); for (const m of A.vr) p.make(m); return p; };
  const aWhite = i => { const r = A.res[i]; return r ? (aLine(i).t ? -r.s : r.s) : undefined; };
  const pvOf = (p, l) => { const o = []; for (const u of l || []) { const m = p.find(u); if (!m) break; o.push(m); p.make(m); } for (let i = o.length; i--;) p.undo(); return o; };
  const sanLine = (p, ms) => { let o = ''; ms.forEach((m, i) => { o += (!p.t ? `${p.n}. ` : !i ? `${p.n}... ` : '') + p.san(m) + ' '; p.make(m); }); ms.forEach(() => p.undo()); return o.trim(); };
  const ask1 = (p0, line, o, alive) => SF.run({ fen: p0, moves: line.map(uci), ...o, alt: async () => { const r = await Eng.call({ k: 'an', fen: p0, line, time: Math.min(700, o.time), depth: o.depth, second: o.pv > 1 }); return [r, r.second].filter(x => x && x.move).map(x => ({ score: x.score, d: x.depth, pv: (x.pv || [x.move]).map(uci) })); } }, alive);

  function aIn(msg) {
    document.body.classList.remove('stick'); A.auto = false; $('a-in').hidden = false; $('a-run').hidden = $('a-out').hidden = true; $('a-err').hidden = !msg; $('a-err').textContent = msg || ''; $('a-txt').value = db.draft || ''; $('a-d' + ({ 10: 0, 16: 2 }[db.opt.deep] ?? 1)).checked = true; $('a-arena').disabled = G.line.length < 2; $('a-cc').style.display = window.ARENA_APP ? 'grid' : 'none'; $('a-nick').value = db.opt.nick || '';
    $('a-old').innerHTML = (db.ana || []).length ? '<h2>Ostatnie analizy</h2>' + db.ana.map((x, i) => `<div><button data-o="${i}">${esc(x.tags.White || 'Białe')} – ${esc(x.tags.Black || 'Czarne')}<small>${esc([x.tags.Result, x.tags.Date, `${Math.ceil(x.line.length / 2)} ruchów`].filter(Boolean).join(', '))}</small></button><button data-r="${i}" aria-label="Usuń analizę">✕</button></div>`).join('') : '';
    A = {}; pos = new Pos(START); FX.flip = false; FX.set(pos); rows(); evalBar(); if (!msg) say('Analiza partii', 'Wklej partię, a silnik oceni każdy ruch i pokaże, co można było zagrać lepiej.');
  }
  function aRead(txt, start) {
    db.draft = txt; let l = []; try { l = Pgn.parse(txt); } catch { $('a-sel').hidden = true; return err('Tej pozycji nie da się wczytać. Sprawdź zapis FEN.'); } games = l; $('a-sel').hidden = l.length < 2; function err(t) { $('a-err').hidden = !t; $('a-err').textContent = t; }
    if (l.length > 1) $('a-sel').innerHTML = l.map((g, i) => `<option value="${i}">${esc(`${g.tags.White || 'Białe'} – ${g.tags.Black || 'Czarne'} ${g.tags.Result || ''} ${g.tags.Date || ''}`)}</option>`).join(''); err('');
    if (!start) return; if (!txt.trim()) return err('Najpierw wklej zapis partii.'); if (/^https?:/i.test(txt.trim())) return err('To link do partii. Potrzebny jest zapis PGN: na chess.com otwórz partię, wybierz Udostępnij i skopiuj PGN.');
    const g = l[l.length > 1 ? +$('a-sel').value || 0 : 0]; if (!g.line.length && g.start === START) return err(g.err || 'Nie widzę tu żadnych ruchów.'); if (g.err) g.warn = g.err + ' Analizuję ruchy do tego miejsca.'; aRun(g);
  }
  async function aRun(g) {
    const nk = (db.opt.nick || '').toLowerCase(), me = g.me ?? (nk && (g.tags.Black || '').toLowerCase() === nk ? 8 : 0), t = ++token; busy = false;
    A = { start: g.start, line: g.line, tags: g.tags, res: [], rates: [], loss: [], i: 0, vr: [], me, run: true }; const B = A, n = g.line.length, d = db.opt.deep || 13, time = { 10: 1500, 13: 3500, 16: 9000 }[d]; save();
    $('a-in').hidden = $('a-out').hidden = true; $('a-run').hidden = false; $('a-prog').firstChild.style.width = '0'; FX.flip = me === 8; pos = aLine(0); FX.set(pos); rows(); evalBar(); coach('…', '#63d8c5', 'Uruchamiam silnik', g.warn || 'Za pierwszym razem trwa to chwilę dłużej.'); $('box').scrollIntoView({ block: 'nearest' });
    const p = new Pos(g.start); for (let i = 0; i <= n; i++) {
      const s = p.status(); let r; if (s === 'mat') r = { s: -Chess.MATE, pv: [] }; else if (s && i === n) r = { s: 0, pv: [] };
      else { const l = await ask1(g.start, g.line.slice(0, i), { depth: d, time, pv: 2 }, () => A === B && B.run); if (A !== B || !B.run || !l) return; r = { s: l[0].score, pv: l[0].pv.slice(0, 8), s2: l[1]?.score, d: l[0].d }; }
      B.res.push(r); $('a-prog').firstChild.style.width = `${(i + 1) / (n + 1) * 100}%`; if (mode === 'ana') { coach(`${Math.round((i + 1) / (n + 1) * 100)}%`, '#63d8c5', 'Analizuję partię', g.warn || `Pozycja ${i + 1} z ${n + 1}. Nie zamykaj tej zakładki.`); evalBar(p.t ? -r.s : r.s); if (i < n) { const m = g.line[i]; pos = p; FX.set(p, { last: [from(m), to(m)] }); } }
      if (i < n) p.make(g.line[i]);
    }
    aRate(B); B.run = false; db.ana = [{ tags: B.tags, start: B.start, line: B.line, res: B.res, me }, ...(db.ana || []).filter(x => !(x.start === B.start && x.line.join() === B.line.join()))].slice(0, 8); save(); if (A === B && mode === 'ana') aOpen();
  }
  function aRate(B) { // oceny liczone z zapisanych wyników silnika
    const p = new Pos(B.start); B.rates = []; B.loss = []; B.cat = [];
    B.line.forEach((m, i) => { const r = B.res[i], q = B.res[i + 1], bm = r.pv[0] ? p.find(r.pv[0]) : 0, book = B.start === START && inBook(B.line.slice(0, i + 1).map(uci)).length > 0; const one = p.moves().length === 1, c = classify(p, m, bm, r.s, m === bm ? Math.max(r.s, -q.s) : -q.s, one ? null : r.s2 ?? r.s, book); if (p.make(m) && !p.moves().length && p.check()) { c.k = c.k === 'geni' ? 'geni' : 'best'; c.loss = 0; } p.undo(); B.rates.push(c.k); B.loss.push(c.loss); if (BAD.includes(c.k)) B.cat[i] = explain(p, m, { move: bm, score: r.s, pv: pvOf(p, r.pv) }, { score: -q.s, pv: [m, ...aAfter(p, m, q.pv)] }, true).c; p.make(m); });
  }
  const aAfter = (p, m, l) => { p.make(m); const o = pvOf(p, l); p.undo(); return o; };
  const acc = l => Math.max(0, Math.min(100, 103.1668 * Math.exp(-4.354 * l) - 3.1669));
  const aSide = i => (new Pos(A.start).t ? i + 1 : i) % 2 * 8;
  const aAcc = (c, f = () => true) => { const v = A.loss.map((l, i) => [l, i]).filter(([, i]) => aSide(i) === c && f(i)); return v.length ? Math.round(v.reduce((s, [l]) => s + acc(l), 0) / v.length) : null; };
  function aOpen() { document.body.classList.add('stick'); $('a-in').hidden = $('a-run').hidden = true; $('a-out').hidden = false; A.i = 0; A.vr = []; A.quiz = null; A.auto = false; FX.flip = A.me === 8; pos = aLine(0); FX.set(pos); aSum(); aUi(); aLive(); if (A.line.length) { const w = aAcc(0), b = aAcc(8), e = A.rates.filter((k, i) => aSide(i) === A.me && BAD.includes(k)).length; coach('✓', '#8be06f', `Trafność: białe ${w}%, czarne ${b}%`, e ? `Po Twojej stronie ${e === 1 ? 'jest 1 ruch' : `do poprawy: ${e}. Zacznij od przycisku`} ${e === 1 ? 'do poprawy. Zacznij od przycisku' : ''} Następny błąd.`.replace(/\s+/g, ' ') : 'Po Twojej stronie nie ma wyraźnych błędów.'); } else say('Pozycja do analizy', 'Ruszaj figurami obu stron, a silnik pokaże najlepsze linie.'); }
  function aSum() {
    if (!A.line.length) { $('a-sum').innerHTML = ''; return; } const cnt = (k, c) => A.rates.filter((x, i) => x === k && aSide(i) === c).length;
    const big = i => { const p = aLine(i); let s = 0; for (let q = 0; q < 120; q++) if (!(q & 136) && p.b[q] && (p.b[q] & 7) > 1 && (p.b[q] & 7) < 6) s += VAL[p.b[q] & 7]; return s; }, ph = A.line.map((_, i) => i < 20 ? 0 : big(i) <= 2700 ? 2 : 1);
    const mine = A.rates.map((k, i) => i).filter(i => aSide(i) === A.me && BAD.includes(A.rates[i])), c = {}; mine.forEach(i => { c[A.cat[i]] = (c[A.cat[i]] || 0) + 1; }); const R = A.start === START ? ph : ph.map(() => -1), pa = [0, 1, 2].map(x => aAcc(A.me, i => R[i] === x));
    const tip = []; const no = k => `${c[k]} ${c[k] === 1 ? 'raz' : 'razy'}`; if (c.mz) tip.push(`Przegapiony mat, ${no('mz')}. Gdy król przeciwnika jest odsłonięty, sprawdź najpierw wszystkie szachy.`); if (c.mp) tip.push(`Dopuszczony mat, ${no('mp')}. Przed ruchem sprawdź, jakie szachy ma przeciwnik.`); if (c.hg) tip.push(`Podstawiona figura, ${no('hg')}. Zanim ruszysz, zobacz, co przeciwnik może zbić.`); if (c.ms) tip.push(`Niewykorzystane zbicie, ${no('ms')}. Co ruch szukaj figur bez obrony.`); if (c.po) tip.push(`Słabszy plan bez straty figury, ${no('po')}. Porównaj swój ruch z linią silnika.`);
    const w = pa.map((v, i) => [v, i]).filter(x => x[0] !== null); if (w.length > 1) { const lo = w.reduce((a, b) => b[0] < a[0] ? b : a); if (lo[0] < 88) tip.push(`Najsłabsza faza to ${['debiut', 'gra środkowa', 'końcówka'][lo[1]]}, trafność ${lo[0]}%.`); }
    $('a-sum').innerHTML = `<h2>Podsumowanie</h2><div class="sum" style="margin-top:10px"><b class="big" style="font-size:32px">${aAcc(0) ?? '–'}%</b><span>trafność<br>białe i czarne</span><b class="big" style="font-size:32px">${aAcc(8) ?? '–'}%</b>${Object.entries(FX.RATE).map(([k, r]) => { const a = cnt(k, 0), b = cnt(k, 8); return a + b ? `<button data-k="${k}" data-c="0" aria-label="${r.n}, białe" ${a ? '' : 'disabled'}>${a}</button><span><em style="background:${r.c}">${r.g}</em>${r.n}</span><button data-k="${k}" data-c="8" aria-label="${r.n}, czarne" ${b ? '' : 'disabled'}>${b}</button>` : ''; }).join('')}</div>
    <div class="hd" style="margin-top:16px"><h2>Twoja strona</h2></div><div class="chips" style="margin-top:8px"><button data-me="0" aria-pressed="${!A.me}">Białe</button><button data-me="8" aria-pressed="${A.me === 8}">Czarne</button></div>${tip.length ? `<h3 style="margin:14px 0 6px">Nad czym popracować</h3><ul>${tip.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${mine.length ? `<div class="btns" style="margin-top:14px"><button id="a-add">Dodaj błędy do zadań</button></div>` : ''}`;
    if ($('a-add')) $('a-add').onclick = e => { let n = 0; for (const i of mine) { if (A.rates[i] === 'niedo') continue; const f = aLine(i).fen(), b = A.res[i].pv[0]; if (b && !db.miss.some(x => x.f === f)) { db.miss.unshift({ k: 'my', f, s: [b], bad: uci(A.line[i]) }); n++; } } db.miss.length = Math.min(40, db.miss.length); save(); e.target.disabled = true; e.target.textContent = n ? `Dodane: ${n}, szukaj w Zadaniach` : 'Wszystkie już są w Zadaniach'; };
  }
  function aGraph() {
    const s = $('a-gr'), W = s.clientWidth || 320, H = 92, n = A.line.length; if (!n) { s.style.display = 'none'; return; } s.style.display = 'block'; const X = i => i / n * (W - 12) + 6; A.ws ||= A.res.map((_, i) => win(aWhite(i))); const Y = i => H - 4 - A.ws[i] * (H - 8);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.innerHTML = `<path fill="#f3e6c6" d="M6 ${H}${A.ws.map((_, i) => `L${X(i).toFixed(1)} ${Y(i).toFixed(1)}`).join('')}L${X(n)} ${H}Z"/><path stroke="#7c8f90" stroke-dasharray="4 5" d="M0 ${H / 2}H${W}"/><path stroke="#ff5f40" stroke-width="3" d="M${X(A.i)} 0V${H}"/>${A.rates.map((k, i) => ['geni', 'swie', 'blad', 'kata'].includes(k) ? `<circle cx="${X(i + 1)}" cy="${Y(i + 1)}" r="5" fill="${FX.RATE[k].c}" stroke="#081a1f" stroke-width="2"/>` : '').join('')}`;
  }
  function aText() {
    if (A.vr.length) { const p = aLine(A.i); coach('W', '#79bdff', 'Wariant', sanLine(p, A.vr)); return; } if (!A.i) return; const i = A.i - 1, p = aLine(i), m = A.line[i], k = A.rates[i], q = FX.RATE[k], r = A.res[i], bm = r.pv[0] ? p.find(r.pv[0]) : 0, nr = `${p.n}${p.t ? '...' : '.'} ${p.san(m)}`; let t;
    if (BAD.includes(k)) t = explain(p, m, { move: bm, score: r.s, pv: pvOf(p, r.pv) }, { score: -A.res[i + 1].s, pv: [m, ...aAfter(p, m, A.res[i + 1].pv)] }) + ` Ocena: ${fmt(aWhite(i))} → ${fmt(aWhite(i + 1))}.`;
    else if (k === 'ksia') t = bookName(A.line.slice(0, i + 1).map(uci)) || 'Znany ruch debiutowy.'; else if (k === 'wymu') t = 'To był jedyny legalny ruch.';
    else { const y = Why(p, m, m === bm ? pvOf(p, r.pv) : [m, ...aAfter(p, m, A.res[i + 1].pv)], m === bm ? r.s : -A.res[i + 1].s); t = (k === 'geni' ? 'Poświęcenie, które działa. ' : k === 'swie' ? 'Jedyny ruch, który trzyma wynik. ' : '') + y; if (m !== bm && bm && k === 'dobr') t += ` Silnik wolał ${p.san(bm)}.`; t = t.trim() || (m === bm || !bm ? 'Silnik zagrałby tak samo.' : `Równie dobry jak ${p.san(bm)}.`); }
    coach(q.g, q.c, `${nr}: ${q.n}`, t);
  }
  function aUi() {
    $('a-mv').innerHTML = listHtml(A.start, A.line, A.rates, A.vr.length ? -1 : A.i) || '<p>Sama pozycja, bez ruchów.</p>'; const on = $('a-mv').querySelector('.on'); if (on) $('a-mv').scrollTop = on.offsetTop - $('a-mv').offsetTop - 70; $('a-open').textContent = (A.start === START && bookName(A.line.map(uci))) || A.tags.Opening || 'Przebieg partii';
    const z = !!A.quiz; $('a-first').disabled = $('a-prev').disabled = !A.i && !A.vr.length; $('a-next').disabled = $('a-last').disabled = A.i >= A.line.length || !!A.vr.length; $('a-play').disabled = !A.line.length || A.i >= A.line.length; $('a-play').textContent = A.auto ? '❚❚' : '▶'; const bad = A.i && !A.vr.length && BAD.includes(A.rates[A.i - 1]);
    $('a-bad').disabled = !A.rates.some((k, i) => aSide(i) === A.me && BAD.includes(k)); $('a-quiz').disabled = !bad && !z; $('a-quiz').textContent = z ? 'Pokaż odpowiedź' : 'Znajdź lepszy'; $('a-pv').disabled = z || !(A.i && A.res[A.i - 1]?.pv.length); $('a-back').disabled = !A.vr.length && !z; $('a-lines').style.display = z ? 'none' : ''; aGraph(); rows(); evalBar(z ? undefined : A.vr.length ? A.vs : aWhite(A.i));
  }
  let lt = 0;
  async function aLive() {
    const id = ++lt, B = A, box = $('a-ln'), p = aPos(), st = p.status(), l0 = [...A.line.slice(0, A.i), ...A.vr]; const show = l => { box.innerHTML = l.map((x, j) => { const s = p.t ? -x.score : x.score, ms = pvOf(p, x.pv).slice(0, 8); return ms.length ? `<button data-u="${uci(ms[0])}"><b class="${s < 0 ? 'm' : ''}">${fmt(s)}</b><span>${sanLine(p, ms)}</span></button>` : ''; }).join(''); $('a-dep').textContent = l[0]?.d ? `głębokość ${l[0].d}` : ''; };
    if (st) { box.innerHTML = `<p>${st === 'mat' ? 'Mat na planszy.' : ENDS[st] + '.'}</p>`; $('a-dep').textContent = ''; if (A.vr.length) { A.vs = st === 'mat' ? (p.t ? Chess.MATE : -Chess.MATE) : 0; evalBar(A.vs); } return; }
    if (!A.vr.length && A.res[A.i]?.pv.length) show([{ score: A.res[A.i].s, pv: A.res[A.i].pv, d: A.res[A.i].d }]); else if (!box.children.length) box.innerHTML = '<p>Liczę…</p>'; if (A.quiz) return; SF.stop(); await new Promise(r => setTimeout(r, 350)); const ok = () => id === lt && A === B && mode === 'ana' && !A.quiz; if (!ok()) return;
    const l = await ask1(A.start, l0, { depth: 18, time: 1500, pv: 3 }, ok); if (!l || !ok()) return; show(l); if (A.vr.length) { A.vs = p.t ? -l[0].score : l[0].score; evalBar(A.vs); } else if (!A.line.length) { A.res[0] = { s: l[0].score, pv: l[0].pv, d: l[0].d }; evalBar(aWhite(0)); }
  }
  function aMark() { if (!A.i || A.vr.length) return; const i = A.i - 1, k = A.rates[i]; if ((BAD.includes(k) || k === 'dobr') && A.res[i].pv[0]) { const u = A.res[i].pv[0]; FX.st.arrows = [{ a: Chess.sq(u), z: Chess.sq(u.slice(2)), col: '#8be06f' }]; FX.touch(); } }
  async function aGo(n, auto) {
    if (!A.line || A.run) return; if (!auto) A.auto = false; n = Math.max(0, Math.min(A.line.length, n)); if (n === A.i && !A.vr.length && !A.quiz) return; const fwd = n === A.i + 1 && !A.vr.length && !A.quiz, t = ++token, m = A.line[n - 1]; busy = false; A.quiz = null; A.from = undefined;
    if (fwd) { pos = aLine(A.i); FX.set(pos, { keep: true, last: FX.st.last }); A.i = n; aUi(); aText(); aLive(); const s = await play(m); if (t !== token) return; rows(); if (s === 'mat') return void await FX.mate(pos.k[pos.t >> 3], attackers(pos), true); FX.badge(to(m), A.rates[n - 1]); aMark(); }
    else { A.i = n; A.vr = []; pos = aLine(n); FX.set(pos, { last: m ? [from(m), to(m)] : null }); if (n) FX.st.badge = { sq: to(m), k: A.rates[n - 1], s: 1 }; aUi(); aText(); aMark(); aLive(); if (!n) say('Pozycja początkowa', 'Idź strzałkami albo dotknij wykresu.'); }
  }
  const aPrev = () => { if (A.vr?.length) { A.auto = false; token++; busy = false; A.vr.pop(); if (!A.vr.length) { const n = A.i; A.i = -1; return aGo(n); } pos = aPos(); const m = A.vr[A.vr.length - 1]; FX.set(pos, { last: [from(m), to(m)] }); aUi(); aText(); aLive(); } else aGo(A.i - 1); };
  async function aPlay() { if (A.auto) { A.auto = false; aUi(); return; } const B = A; A.auto = true; aUi(); while (B.auto && A === B && mode === 'ana' && B.i < B.line.length) { await aGo(B.i + 1, true); if (B.auto) await new Promise(r => setTimeout(r, BAD.includes(B.rates[B.i - 1]) ? 2200 : 650)); } B.auto = false; if (A === B && mode === 'ana') aUi(); }
  function aBad() { const n = A.line.length, from0 = A.quiz ? A.quiz.i + 1 : A.i; for (let j = 0; j < n; j++) { const i = (from0 + j) % n; if (aSide(i) === A.me && BAD.includes(A.rates[i])) { A.vr = []; return aGo(i + 1); } } }
  async function aVar(m, drag) { // własny wariant na planszy
    A.auto = false; if (A.quiz) return aTry(m, drag); if (!A.vr.length && A.line[A.i] === m) return aGo(A.i + 1); busy = true; const t = ++token; A.vr.push(m); const s = await play(m, { drag }); if (t !== token) return; busy = false; aUi(); aText(); aLive(); if (s === 'mat') FX.mate(pos.k[pos.t >> 3], attackers(pos), true);
  }
  function aQuiz() {
    if (A.quiz) { const q = A.quiz; A.quiz = null; return void aLineShow(q.i); } A.auto = false; token++; busy = false; const i = A.i - 1; A.quiz = { i }; A.vr = []; pos = aLine(i); const l = A.line[i - 1]; FX.set(pos, { last: l ? [from(l), to(l)] : null }); A.i = i; aUi(); say(`Ruch ${pos.n}, ${pos.t ? 'czarne' : 'białe'}`, `W partii było ${pos.san(A.line[i])}. Znajdź coś lepszego.`);
  }
  async function aTry(m, drag) {
    busy = true; const t = ++token, q = A.quiz, r = A.res[q.i], u = uci(m), p = aLine(q.i), y = p.san(m); let loss = 0, l = null; const best = u === r.pv[0], last = FX.st.last; await FX.move(pos, m, { drag }); if (t !== token) return;
    if (!best) { coach('…', '#63d8c5', y, 'Sprawdzam ten ruch.'); l = await ask1(A.start, [...A.line.slice(0, q.i), m], { depth: 13, time: 2500, pv: 1 }, () => t === token); if (t !== token) return; p.make(m); const s = p.status(); p.undo(); loss = win(r.s) - (s === 'mat' ? 1 : l?.length ? win(-l[0].score) : .5); }
    if (best || loss < .035) { pos.make(m); A.quiz = null; A.vr = [m]; A.from = q.i; FX.badge(to(m), 'best'); aUi(); coach('★', '#8be06f', best ? `${y}: to najlepszy ruch` : `${y}: też dobrze`, best ? Why(p, m, pvOf(p, r.pv), r.s) || 'Dokładnie to wybrał silnik.' : `Silnik wybrał ${p.san(p.find(r.pv[0]))}, ale różnica jest mała.`); busy = false; aLive(); return; }
    const rep = l?.[0]?.pv[0]; let why = 'To nie poprawia pozycji.'; if (rep) { p.make(m); const b = p.find(rep), x = b && p.b[to(b)]; if (x && Chess.see(p, to(b)) >= 100) why = `Przeciwnik odpowie ${p.san(b)} i zbije ${ACC[x & 7]}.`; else if (b) why = `Przeciwnik odpowie ${p.san(b)}.`; p.undo(); }
    await FX.wrong(to(m)); if (t !== token) return; FX.set(pos, { last }); coach('✕', '#ff9f55', `${y} nie pomaga`, `${why} Szukaj dalej.`); busy = false;
  }
  async function aLineShow(i) { // odtwarza linię silnika zamiast ruchu z partii
    A.auto = false; const t = ++token; busy = true; A.i = i; A.vr = []; A.quiz = null; pos = aLine(i); FX.set(pos); const ms = pvOf(aLine(i), A.res[i].pv).slice(0, 6); aUi(); const y = Why(aLine(i), ms[0], ms, A.res[i].s); await FX.wait(350);
    for (const m of ms) { if (t !== token) return; A.vr.push(m); const s = await play(m); if (t !== token) return; aUi(); coach('★', '#8be06f', 'Linia silnika', `${sanLine(aLine(i), A.vr)}${y ? '. ' + y : ''}`); if (s) break; await FX.wait(620); } if (t !== token) return; busy = false; A.from = i; aLive();
  }
  $('a-txt').oninput = () => aRead($('a-txt').value); $('a-go').onclick = () => aRead($('a-txt').value, true); $('a-demo').onclick = () => { $('a-txt').value = DEMO_PGN; aRead(DEMO_PGN, true); }; $('a-stop').onclick = () => { A.run = false; SF.stop(); token++; aIn(); };
  $('a-arena').onclick = () => aArena(); const aArena = () => { const r = G.over === 'mat' ? (line(G.line.length).t ? '1-0' : '0-1') : G.over === 'czas' ? (G.lost ? '1-0' : '0-1') : G.over ? '½' : '', b = LV[G.lv][0]; aRun({ start: G.start, line: G.line.slice(), me: G.human, tags: { White: G.human ? b : 'Ty', Black: G.human ? 'Ty' : b, Result: r } }); };
  $('a-file').onclick = () => $('a-f').click(); $('a-f').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('a-txt').value = (await f.text()).slice(0, 2e6); e.target.value = ''; aRead($('a-txt').value); if (games.length === 1) aRead($('a-txt').value, true); };
  for (const x of document.querySelectorAll('[name=a-d]')) x.onchange = () => { db.opt.deep = +x.value; save(); };
  $('a-old').onclick = e => { const o = e.target.closest('[data-o]'), r = e.target.closest('[data-r]'); if (r) { db.ana.splice(+r.dataset.r, 1); save(); aIn(); } if (o) { const x = db.ana[+o.dataset.o]; token++; A = { ...x, i: 0, vr: [], run: false }; aRate(A); aOpen(); } };
  $('a-first').onclick = () => aGo(0); $('a-last').onclick = () => aGo(A.line.length); $('a-prev').onclick = aPrev; $('a-next').onclick = () => aGo(A.i + 1); $('a-play').onclick = aPlay; $('a-bad').onclick = aBad; $('a-quiz').onclick = aQuiz; $('a-pv').onclick = () => aLineShow(A.vr.length && A.from === A.i ? A.i : A.i - 1);
  $('a-back').onclick = () => { if (A.quiz) { const i = A.quiz.i; A.i = -1; return aGo(i + 1); } const n = A.from === A.i ? A.i + 1 : A.i; A.from = undefined; A.i = -1; aGo(n); }; $('a-flip').onclick = () => { FX.flip = !FX.flip; rows(); }; $('a-new').onclick = () => { token++; busy = false; aIn(); };
  $('a-mv').onclick = e => { const b = e.target.closest('[data-i]'); if (b) aGo(+b.dataset.i); }; $('a-ln').onclick = e => { const b = e.target.closest('[data-u]'); if (b && !busy) { const m = pos.find(b.dataset.u); if (m) aVar(m); } };
  $('a-sum').onclick = e => { const b = e.target.closest('[data-k]'), s = e.target.closest('[data-me]'); if (s) { A.me = +s.dataset.me; const x = db.ana?.find(x => x.line.join() === A.line.join()); if (x) x.me = A.me; FX.flip = A.me === 8; save(); aSum(); aUi(); } if (b) { const n = A.line.length; for (let j = 0; j < n; j++) { const i = (A.i + j) % n; if (A.rates[i] === b.dataset.k && aSide(i) === +b.dataset.c) { aGo(i + 1); $('box').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); return; } } } };
  { const s = $('a-gr'); const pk = e => { const b = s.getBoundingClientRect(); aGo(Math.round((e.clientX - b.left - 6) / (b.width - 12) * A.line.length)); }; s.onpointerdown = pk; s.onpointermove = e => { if (e.buttons) pk(e); }; const ro = new ResizeObserver(() => { if (mode === 'ana' && A.res && !A.run) aGraph(); }); ro.observe(s); }
  // pobieranie z chess.com działa tylko w zainstalowanej wersji (strona w Claude nie ma dostępu do sieci)
  $('a-get').onclick = async () => {
    const n = $('a-nick').value.trim(); if (!n) return; db.opt.nick = n; save(); const b = $('a-get'), err = t => { $('a-err').hidden = !t; $('a-err').textContent = t; }; b.disabled = true; b.textContent = 'Pobieram'; err('');
    try { const j = async u => { for (let k = 0; ; k++) { try { const r = await fetch(u, k ? { cache: 'reload' } : {}); if (r.status === 404 || r.ok) { if (!r.ok) throw Error(404); return r.json(); } throw Error(r.status); } catch (e) { if (e.message === '404' || k > 3) throw e; await new Promise(r => setTimeout(r, 500 * (k + 1))); } } }, l = (await j(`https://api.chess.com/pub/player/${encodeURIComponent(n.toLowerCase())}/games/archives`)).archives.slice(-2).reverse(); let g = []; for (const u of l) { if (g.length >= 20 || !u.startsWith('https://api.chess.com/')) break; g.push(...(await j(u)).games.filter(x => x.rules === 'chess' && x.pgn).reverse()); } if (!g.length) err('Nie ma tu jeszcze partii z ostatnich miesięcy.'); else { $('a-txt').value = g.slice(0, 20).map(x => x.pgn.trim()).join('\n\n'); aRead($('a-txt').value); say(`Pobrane partie: ${Math.min(20, g.length)}`, 'Wybierz partię z listy i dotknij Analizuj partię.'); } }
    catch (e) { err(e.message === '404' ? 'Nie znajduję takiego gracza na chess.com.' : 'Nie udało się połączyć z chess.com. Spróbuj później albo wklej PGN.'); } b.disabled = false; b.textContent = 'Pobierz';
  };

  // ---------- zadania ----------
  const CATS = { m1: 'Mat w 1', m2: 'Mat w 2', m3: 'Mat w 3 i 4', t: 'Taktyka', my: 'Moje błędy' };
  const listOf = c => c === 'my' ? db.miss : PUZZLES.filter(p => p.k === c);
  const pid = z => z.f.split(' ').slice(0, 2).join(' ');
  function cats() { $('z-cat').innerHTML = Object.entries(CATS).map(([k, n]) => { const l = listOf(k); return `<button data-k="${k}" aria-pressed="${k === db.cat}">${n}<small>${k === 'my' ? l.length : l.filter(z => db.done[pid(z)]).length + '/' + l.length}</small></button>`; }).join(''); $('z-str').textContent = Z.streak || 0; $('z-best').textContent = db.best; }
  function puzzle(next) {
    token++; busy = false; FX.st.coords = true; const l = listOf(db.cat); cats();
    if (!l.length) { Z = { streak: Z.streak || 0, side: 0 }; pos = new Pos('4k3/8/8/8/8/8/8/4K3 w - - 0 1'); FX.flip = false; FX.set(pos); rows(); say('Nie masz jeszcze błędów do ćwiczenia', 'Zagraj partię z trenerem. Twoje błędy i katastrofy trafią tutaj jako zadania.'); $('z-hint').disabled = $('z-show').disabled = $('z-next').disabled = true; return; }
    let i = Z.i ?? -1; if (next || i < 0 || i >= l.length) { let k = 0; do { i = (i + 1) % l.length; k++; } while (k < l.length && db.cat !== 'my' && db.done[pid(l[i])]); }
    const z = l[i]; pos = new Pos(z.f); Z = { i, z, step: 0, streak: Z.streak || 0, side: pos.t, clean: true, end: false, h: 0 }; FX.flip = pos.t === 8; FX.set(pos); rows(); evalBar();
    $('z-hint').disabled = $('z-show').disabled = $('z-next').disabled = false; const who = pos.t ? 'Czarne na ruchu' : 'Białe na ruchu', n = (z.s.length + 1) / 2;
    if (z.k === 'my') say(who, `Tu zagrałeś ${pos.san(pos.find(z.bad))}. Znajdź lepszy ruch.`); else say(who, z.k === 't' ? (n > 1 ? `Zdobądź przewagę w ${n} ruchach.` : 'Zdobądź przewagę jednym ruchem.') : `Mat w ${n}.`);
  }
  async function zMove(m, drag) {
    busy = true; const t = token, ok = uci(m) === Z.z.s[Z.step]; let mate = false; if (!ok && Z.z.k[0] === 'm') { pos.make(m); mate = pos.status() === 'mat'; pos.undo(); }
    if (!ok && !mate) { const l = FX.st.last; await FX.move(pos, m, { drag }); if (t !== token) return; await FX.wrong(to(m)); if (t !== token) return; Z.streak = 0; Z.clean = false; FX.set(pos, { last: l }); cats(); coach('✕', '#ff9f55', 'To nie ten ruch', 'Pozycja wróciła. Spróbuj jeszcze raz.'); busy = false; return; }
    const s = await play(m, { drag }); if (t !== token) return; Z.step++;
    if (s === 'mat' || Z.step >= Z.z.s.length) return solved(s === 'mat'); FX.right(to(m), Z.streak); coach('✓', '#8be06f', 'Dobrze', 'Graj dalej.');
    await FX.wait(420); if (t !== token) return; const r = pos.find(Z.z.s[Z.step]); await play(r); if (t !== token) return; Z.step++; busy = false; rows();
  }
  async function solved(mt) {
    const t = token; Z.end = true; if (Z.clean) Z.streak++; db.best = Math.max(db.best, Z.streak); if (Z.z.k === 'my') { if (Z.clean) db.miss.splice(Z.i--, 1); } else db.done[pid(Z.z)] = 1; cats(); save();
    const sq = to(pos.st[pos.st.length - 1].m); coach('✓', '#8be06f', Z.clean ? (Z.streak > 2 ? `Rozwiązane. Seria ${Z.streak}` : 'Rozwiązane') : 'Rozwiązane z pomocą', 'Dotknij Następne, żeby grać dalej.');
    if (mt) await FX.mate(pos.k[pos.t >> 3], attackers(pos), true); else { FX.right(sq, 6); if (Z.streak && Z.streak % 5 === 0) FX.confetti(); } if (t === token) busy = false;
  }
  function zHint(show) { if (busy || Z.end || !Z.z) return; const m = pos.find(Z.z.s[Z.step]); if (!m) return; Z.clean = false; Z.streak = 0; cats(); FX.clear(); if (show || Z.h === Z.step + 1) { FX.st.arrows = [{ a: from(m), z: to(m) }]; say(`Ruch: ${pos.san(m)}`, 'Wykonaj go na planszy.'); } else { Z.h = Z.step + 1; FX.st.mark = [[from(m), '#63f0d8']]; say(`Rusza ${FIG[pos.b[from(m)] & 7]} na ${name(from(m))}`); } FX.touch(); }

  // ---------- pola ----------
  function kNext() { let s; do s = (Math.random() * 8 | 0) * 16 + (Math.random() * 8 | 0); while (s === KP.s); KP.s = s; }
  function kShow() { coach(KP.on ? KP.left : 30, '#63d8c5', KP.on ? `Znajdź ${name(KP.s)}` : KP.n !== undefined ? `Koniec. Trafione pola: ${KP.n}` : 'Znajdź pole na czas', KP.on ? '' : KP.n !== undefined ? (KP.n >= db.kbest && KP.n ? 'To Twój rekord.' : `Rekord: ${db.kbest}.`) : 'Naciśnij Start pod planszą.'); $('k-sc').textContent = KP.n || 0; $('k-best').textContent = db.kbest; }
  function kStart() { clearInterval(KP.iv); KP = { on: true, n: 0, left: 30, s: -1 }; kNext(); kShow(); $('k-go').textContent = 'Od nowa'; KP.iv = setInterval(() => { KP.left--; if (KP.left <= 0) { clearInterval(KP.iv); KP.on = false; db.kbest = Math.max(db.kbest, KP.n); $('k-go').textContent = 'Start, 30 sekund'; if (KP.n) FX.confetti(); save(); } kShow(); }, 1000); $('box').scrollIntoView({ block: 'nearest' }); }
  function kTap(s) { if (!KP.on || s < 0) return; if (s === KP.s) { KP.n++; FX.right(s, KP.n); const t = KP.n; setTimeout(() => { if (KP.n === t) { FX.st.mark = null; FX.touch(); } }, 260); kNext(); } else FX.wrong(s); kShow(); }

  // ---------- poligon efektów ----------
  const DEMO = { 1: ['6k1/ppp2ppp/8/3X4/4P3/8/PPP2PPP/R2Q1RK1', 'e4d5'], 2: ['6k1/ppp2ppp/8/3X4/8/2N5/PPP2PPP/R4RK1', 'c3d5'], 3: ['7k/ppp2ppp/8/3X4/8/8/B4PPP/R4RK1', 'a2d5'], 4: ['6k1/ppp2ppp/8/3X4/8/8/PPP2PPP/3R2K1', 'd1d5'], 5: ['6k1/ppp2ppp/8/3X4/8/8/PPP2PPP/R2Q1RK1', 'd1d5'], 6: ['6k1/ppp2ppp/8/3X4/3K4/8/PPP2PPP/R4R2', 'd4d5'] };
  const EV = { szach: 'Szach', mat: 'Mat', rosz: 'Roszada', awans: 'Przemiana', przel: 'W przelocie', geni: 'Genialny ruch', kata: 'Katastrofa', start: 'Rozstawienie' };
  const demoPos = f => { pos = new Pos(f.includes(' ') ? f : f + ' w - - 0 1'); FX.flip = false; FX.st.coords = true; FX.set(pos); rows(); };
  async function kill(t) { const n = ++token; demoPos(DEMO[t][0].replace('X', rnd(['p', 'n', 'b', 'r', 'q']))); const k = db.opt.style === 'own' ? FX.OWN[t] : db.opt.style; say(`Zbija ${FIG[t]}`, `Efekt: ${{ kamien: 'kamień', krater: 'krater', promien: 'promień', taran: 'taran', burza: 'burza', otchlan: 'otchłań', ogien: 'ogień', lod: 'lód' }[k]}.`); await FX.wait(260); if (n !== token) return; const a = Chess.sq(DEMO[t][1]), z = Chess.sq(DEMO[t][1].slice(2)); await FX.move(pos, a | z << 7); }
  async function event(k) {
    const n = ++token, go = async (f, u) => { demoPos(f); await FX.wait(300); if (n !== token) return; const m = pos.find(u); return play(m); }; say(EV[k], '');
    if (k === 'szach') await go('6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - - 0 1', 'd1d8'); if (k === 'mat') { await go('6k1/ppp2ppp/8/4n3/8/2P5/PP3PPP/3R2K1 w - - 0 1', 'd1d8'); if (n === token) await FX.mate(pos.k[1], attackers(pos), true); }
    if (k === 'rosz') await go('r3k2r/ppp2ppp/8/8/8/8/PPP2PPP/R3K2R w KQkq - 0 1', 'e1g1'); if (k === 'awans') await go('8/3P1pkp/6p1/8/8/8/5PPP/6K1 w - - 0 1', 'd7d8q'); if (k === 'przel') await go('6k1/ppp2ppp/8/3pP3/8/8/PPP2PPP/6K1 w - d6 0 1', 'e5d6');
    if (k === 'geni') { await go('r4rk1/pp3ppp/2n5/3q4/8/5N2/PP3PPP/R2Q1RK1 w - - 0 1', 'd1d5'); if (n === token) FX.badge(Chess.sq('d5'), 'geni'); } if (k === 'kata') { await go('r4rk1/pp3ppp/2n5/3q4/8/5N2/PP3PPP/R2Q1RK1 w - - 0 1', 'f3d4'); if (n === token) FX.badge(Chess.sq('d4'), 'kata'); }
    if (k === 'start') { demoPos(START); FX.set(pos, { drop: true }); }
  }
  const styleChips = () => { const h = Object.entries(FX.STYLES).map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${db.opt.style === k}">${n}</button>`).join(''); $('x-style').innerHTML = $('s-style').innerHTML = h; };
  for (const i of ['x-style', 's-style']) $(i).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; db.opt.style = FX.cfg.style = b.dataset.s; styleChips(); save(); if (i === 'x-style') kill(1 + Math.random() * 5 | 0); };
  $('x-kill').innerHTML = [1, 2, 3, 4, 5, 6].map(t => `<button data-t="${t}">${FIG[t][0].toUpperCase() + FIG[t].slice(1)}</button>`).join(''); $('x-ev').innerHTML = Object.entries(EV).map(([k, n]) => `<button data-e="${k}">${n}</button>`).join('');
  $('x-kill').onclick = e => { const b = e.target.closest('[data-t]'); if (b) kill(+b.dataset.t); }; $('x-ev').onclick = e => { const b = e.target.closest('[data-e]'); if (b) event(b.dataset.e); };
  $('x-slow').onclick = e => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', on); FX.slow = on ? .25 : 1; };

  const RD = { geni: 'udane poświęcenie figury', swie: 'jedyny ruch trzymający przewagę', best: 'wybór silnika', dobr: 'solidny ruch', ksia: 'znany ruch debiutowy', wymu: 'jedyny legalny ruch', niedo: 'trochę oddaje', blad: 'wyraźnie oddaje', kata: 'traci figurę, partię albo wygraną' };
  $('leg-r').innerHTML = Object.entries(FX.RATE).map(([k, r]) => `<li><span class="k r" style="background:${r.c}">${r.g}</span><span><b>${r.n}</b>: ${RD[k]}</span></li>`).join('');

  // ---------- sterowanie ----------
  const mine = () => mode === 'ana' ? !busy && !A.run && !!A.line : mode === 'gra' ? PL ? !busy : !busy && !G.over && G.view === G.line.length && pos.t === G.human : mode === 'zad' ? !busy && !Z.end && !!Z.z : mode === 'fx' ? !busy : false;
  async function choose(a, z, drag) {
    let ms = FX.st.dots.filter(m => to(m) === z && from(m) === a); if (!ms.length) return false; let m = ms[0];
    if (promo(m)) { const k = await ask(pos.t); if (!k) { FX.clear(); FX.touch(); return true; } m = ms.find(x => promo(x) === k); }
    if (mode === 'ana') aVar(m, drag); else if (mode === 'gra') { if (PL) planMove(m, drag); else human(m, drag); } else if (mode === 'zad') zMove(m, drag); else { const t = token; busy = true; await play(m, { drag }); if (t === token) { busy = false; if (pos.status() === 'mat') FX.mate(pos.k[pos.t >> 3], attackers(pos), true); rows(); } } return true;
  }
  function ask(c) { return new Promise(r => { const d = $('d-pro'); d.querySelector('.opt').innerHTML = [5, 4, 3, 2].map(t => `<button type="button" data-t="${t}" aria-label="${FIG[t]}"><img src="${Art.img(t | c)}" alt=""></button>`).join(''); let v = 0; d.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { v = +b.dataset.t; d.close(); } }; d.onclose = () => r(v); d.showModal(); }); }
  const select = s => { FX.st.predots = false; FX.st.sel = s; FX.st.mark = null; FX.st.arrows = []; FX.st.dots = pos.moves(s); Snd.play('pick'); FX.touch(); };
  const own = s => s >= 0 && pos.b[s] && (pos.b[s] & 8) === pos.t;
  function tap(s) { if (mode === 'pola') return kTap(s); if (mode === 'gra' && G.view < G.line.length) { view(G.line.length); return; } if (waiting()) return preTap(s); if (!mine()) return; if (FX.st.sel >= 0 && s !== FX.st.sel && FX.st.dots.some(m => to(m) === s)) return void choose(FX.st.sel, s); if (own(s) && s !== FX.st.sel) return select(s); FX.st.sel = -1; FX.st.dots = []; FX.touch(); }
  const cv = $('cv'); let D = null, W = null, pen = false; // D: przeciągana figura, W: rysowana strzałka, pen: przycisk Rysuj
  const wipe = () => { if (FX.st.ua.length || FX.st.um.length) { FX.st.ua = []; FX.st.um = []; FX.touch(); } };
  const mark = (a, z) => { const S = FX.st; if (a === z) S.um = S.um.includes(a) ? S.um.filter(x => x !== a) : [...S.um, a]; else { const i = S.ua.findIndex(x => x.a === a && x.z === z); S.ua = i < 0 ? [...S.ua, { a, z }] : S.ua.filter((_, j) => j !== i); } FX.touch(); };
  for (const b of document.querySelectorAll('.draw')) b.onclick = () => { pen = !pen; for (const x of document.querySelectorAll('.draw')) { x.setAttribute('aria-pressed', pen); x.textContent = pen ? 'Gotowe' : 'Rysuj'; } if (pen) say('Rysowanie', 'Przeciągnij palcem, żeby narysować strzałkę. Dotknij pola, żeby je zaznaczyć.'); else wipe(); };
  const grab = s => waiting() ? preOwn(s) : mine() && own(s);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('touchstart', e => { const t = e.changedTouches[0], s = FX.hit(t.clientX, t.clientY); if (s >= 0 && (pen || (mode === 'pola' ? KP.on : grab(s) || FX.st.sel >= 0))) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointerdown', e => {
    Snd.init(); const s = FX.hit(e.clientX, e.clientY); if (s < 0 || mode === 'pola' && e.button) return; const cap = () => { try { cv.setPointerCapture(e.pointerId); } catch { /* */ } };
    if (e.button === 2 || (pen && !e.button && mode !== 'pola')) { if (D) { D = null; FX.drag(-1); } W = { a: s, n: FX.st.ua.length, base: FX.st.ua }; cap(); return; } if (e.button) return; wipe(); const was = FX.st.sel;
    if (mode !== 'pola' && grab(s)) { const w = waiting(); if (w && was >= 0 && was !== s && FX.st.dots.some(m => to(m) === s)) { preAdd(was, s); return; } if (was !== s) w ? preSel(s) : select(s); D = { s, x: e.clientX, y: e.clientY, was: was === s, on: false, src: w ? vb().o[s] ?? s : s }; cap(); } else tap(s);
  });
  cv.addEventListener('pointermove', e => {
    if (W) { const z = FX.hit(e.clientX, e.clientY); FX.st.ua = z >= 0 && z !== W.a ? [...W.base, { a: W.a, z }] : W.base; FX.touch(); return; }
    if (!D) return; if (!D.on && Math.hypot(e.clientX - D.x, e.clientY - D.y) > 7) D.on = true; if (D.on) FX.drag(D.src, e.clientX, e.clientY);
  });
  const up = e => {
    if (W) { const w = W; W = null; FX.st.ua = w.base; const z = e.type === 'pointerup' ? FX.hit(e.clientX, e.clientY) : -1; if (z >= 0) mark(w.a, z); else FX.touch(); return; }
    if (!D) return; const d = D; D = null; FX.drag(-1);
    if (d.on) { const z = e.type === 'pointerup' ? FX.hit(e.clientX, e.clientY) : -1; if (z >= 0 && z !== d.s) { if (waiting()) { if (FX.st.sel === d.s && FX.st.dots.some(m => to(m) === z)) preAdd(d.s, z); } else if (mine()) choose(d.s, z, true); } } else if (d.was) { FX.st.sel = -1; FX.st.dots = []; FX.touch(); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; let s = FX.st.cur < 0 ? (FX.flip ? 119 : 0) : FX.st.cur; if (k) { e.preventDefault(); if (FX.st.cur >= 0) { const g = FX.flip ? -1 : 1, f = (s & 7) + k[0] * g, r = (s >> 4) + k[1] * g; if (f >= 0 && f < 8 && r >= 0 && r < 8) s = r * 16 + f; } FX.st.cur = s; cv.setAttribute('aria-label', `Pole ${name(s)}${pos.b[s] ? ', ' + FIG[pos.b[s] & 7] + (pos.b[s] & 8 ? ' czarny' : ' biały') : ''}`); FX.touch(); } else if ((e.key === 'Enter' || e.key === ' ') && FX.st.cur >= 0) { e.preventDefault(); Snd.init(); tap(FX.st.cur); } });
  cv.addEventListener('focus', FX.touch); cv.addEventListener('blur', FX.touch);
  addEventListener('keydown', e => { if (e.target.closest('input,select,textarea,dialog,canvas')) return; if (mode === 'ana' && A.line) { if (e.key === 'ArrowLeft') aPrev(); if (e.key === 'ArrowRight') aGo(A.i + 1); } if (mode !== 'gra') return; if (e.key === 'ArrowLeft') view(G.view - 1); if (e.key === 'ArrowRight') view(G.view + 1); });
  for (const e of ['pointerdown', 'touchend', 'click']) document.addEventListener(e, Snd.init); // iPhone budzi dźwięk dopiero po puszczeniu palca

  $('g-undo').onclick = undo; $('g-hint').onclick = hint; $('g-flip').onclick = () => { FX.flip = !FX.flip; rows(); clkUi(); }; $('g-prev').onclick = () => view(G.view - 1); $('g-next').onclick = () => view(G.view + 1);
  $('mv').onclick = e => { const b = e.target.closest('[data-i]'); if (b) view(+b.dataset.i); };
  $('z-cat').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { db.cat = b.dataset.k; Z.i = -1; puzzle(); save(); } }; $('z-hint').onclick = () => zHint(false); $('z-show').onclick = () => zHint(true); $('z-next').onclick = () => puzzle(true);
  $('k-go').onclick = kStart; $('k-flip').onclick = () => { FX.flip = !FX.flip; rows(); };
  for (const b of document.querySelectorAll('[data-x]')) b.onclick = () => b.closest('dialog').close();

  // ---------- okna ----------
  const endgame = t => { if (t === 'P') return rnd(['4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', '3k4/8/3K4/3P4/8/8/8/8 w - - 0 1', '8/8/2k5/8/2K5/8/2P5/8 w - - 0 1', '5k2/8/5K2/5P2/8/8/8/8 w - - 0 1']); for (;;) { const b = Array(64).fill(''), s = () => { let i; do i = Math.random() * 64 | 0; while (b[i]); return i; }; b[[27, 28, 35, 36][Math.random() * 4 | 0]] = 'k'; b[s()] = 'K'; for (const x of t) b[s()] = x; let f = ''; for (let r = 0; r < 8; r++) { let n = 0; for (let c = 0; c < 8; c++) { const x = b[r * 8 + c]; if (x) { f += (n || '') + x; n = 0; } else n++; } f += (n || '') + (r < 7 ? '/' : ''); } f += ' w - - 0 1'; const p = new Pos(f); if (p.hit(p.k[1], 0) || p.hit(p.k[0], 8)) continue; if (t === 'BB' && p.bare()) continue; if (p.moves().some(m => { p.make(m); const bad = p.pseudo(true).some(q => p.b[to(q)] && (p.make(q) | (p.undo(), 0))); p.undo(); return !bad; })) return f; } };
  $('n-lv').innerHTML = LV.map(([n, d], i) => `<label><input type="radio" name="n-l" id="n-l${i}" value="${i}"><span>${n}<br><small>${d}</small></span></label>`).join('');
  const TCS = [['Bez zegara', null], ['1 min', [60, 0]], ['3 min +2\u00a0s', [180, 2]], ['5 min', [300, 0]], ['10 min', [600, 0]], ['15 min +10\u00a0s', [900, 10]]];
  $('n-tc').innerHTML = TCS.map(([n], i) => `<label><input type="radio" name="n-t" id="n-t${i}" value="${i}"><span>${n}</span></label>`).join('');
  $('g-new').onclick = () => { $('n-t' + (db.opt.tc || 0)).checked = true; $('n-l' + db.opt.lv).checked = true; $('n-err').hidden = true; $('d-new').showModal(); }; $('n-st').onchange = () => { $('n-fw').hidden = $('n-st').value !== 'fen'; };
  $('n-ok').onclick = () => {
    const lv = +document.querySelector('[name=n-l]:checked').value, c = document.querySelector('[name=n-c]:checked').value, st = $('n-st').value; let start = START, human = c === 'b' ? 8 : c === 'w' ? 0 : Math.random() < .5 ? 0 : 8;
    if (st === 'fen') { try { const p = new Pos($('n-fen').value); if (p.hit(p.k[p.t ? 0 : 1], p.t)) throw 0; start = p.fen(); } catch { $('n-err').hidden = false; return; } } else if (st) { start = endgame(st); human = 0; }
    const ti = +document.querySelector('[name=n-t]:checked').value; db.opt.tc = ti; db.opt.lv = lv; $('d-new').close(); startGame({ lv, human, start, tc: TCS[ti][1] });
  };
  $('b-set').onclick = () => { const p = db.opt.pow; $(p === 1 ? 's-p2' : p ? 's-p1' : 's-p0').checked = true; $('s-snd').checked = db.opt.snd; $('s-coach').checked = db.opt.coach; $('s-eval').checked = db.opt.ev; $('s-pre').checked = db.opt.pre; $('d-set').showModal(); };
  $('d-set').addEventListener('change', () => { db.opt.pow = FX.cfg.pow = +document.querySelector('[name=s-p]:checked').value; db.opt.snd = Snd.on = $('s-snd').checked; const c = $('s-coach').checked; if (c && !db.opt.coach && mode === 'gra' && !busy && !G.over && pos.t === G.human) { db.opt.coach = c; prep(); } db.opt.coach = c; db.opt.ev = $('s-eval').checked; db.opt.pre = $('s-pre').checked; if (!db.opt.pre) preDrop(); if (mode === 'gra') evalBar(G.evs[G.view]); save(); });

  function setMode(m) {
    if (KP.iv) { clearInterval(KP.iv); KP = { on: false }; $('k-go').textContent = 'Start, 30 sekund'; } if (G && mode === 'gra') { clkStop(); save(); } token++; busy = false; PL = null; Q = []; mode = db.mode = m; if (pen) document.querySelector('.draw').click(); clkUi(); FX.slow = 1; document.body.classList.remove('stick'); if (A.run) { A.run = false; A = {}; SF.stop(); } A.auto = false; $('x-slow').setAttribute('aria-pressed', false);
    for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-selected', b.dataset.m === m); for (const x of ['gra', 'ana', 'zad', 'pola', 'fx']) $('p-' + x).hidden = x !== m;
    if (m === 'ana') { if (A.res && !A.run && A.rates) { const n = A.i; A.vr = []; A.quiz = null; A.i = -1; document.body.classList.add('stick'); $('a-in').hidden = $('a-run').hidden = true; $('a-out').hidden = false; FX.flip = A.me === 8; FX.st.coords = true; aGo(n); } else { FX.st.coords = true; aIn(); } save(); return; } if (m === 'gra') startGame({ ...G, view: 0, over: '' }, !G.line.length); if (m === 'zad') puzzle(); if (m === 'pola') { pos = new Pos(START); pos.b.fill(0); FX.flip = false; FX.set(pos); FX.st.coords = false; rows(); kShow(); } if (m === 'fx') { styleChips(); demoPos(DEMO[5][0].replace('X', 'q')); say('Poligon efektów', 'Wybierz, kto zbija. Możesz też sam ruszać figurami.'); } evalBar(m === 'gra' ? G.evs[G.view] : undefined); save();
  }
  document.querySelector('nav').onclick = e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); };
  addEventListener('claude:export', e => e.detail.setRows?.('#mv', G.san.map((s, i) => ({ 'Nr': i + 1, 'Ruch': s, 'Ocena': FX.RATE[G.rates[i]]?.n || '' }))));

  function boot(d) {
    take(d); G = fresh(db.game && Array.isArray(db.game.line) ? db.game : { lv: db.opt.lv }); try { line(G.line.length); } catch { G = fresh(); }
    if (!(db.mode in { gra: 1, ana: 1, zad: 1, pola: 1, fx: 1 })) db.mode = 'gra'; FX.cfg.pow = db.opt.pow; FX.cfg.style = db.opt.style in FX.STYLES ? db.opt.style : 'own'; Snd.on = db.opt.snd; FX.resize(); styleChips(); setMode(db.mode);
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => (save(), db)); hot?.ready ? hot.ready(boot) : boot(hot?.data);
  window.__A = { get G() { return G; }, get Z() { return Z; }, get A() { return A; }, get busy() { return busy; }, get Q() { return Q; }, get PL() { return PL; }, clk: () => [clkOn, G.tm && [clkLeft(0), clkLeft(8)]], get pos() { return pos; }, startGame, setMode, kill, event, KP: () => KP };
}
