// Figury i plansza rysowane kodem (ścieżki w siatce 100x100, stopa figury na y=91)
const Art = (() => {
  const INK = '#081a1f';
  const PAL = {
    0: { a: '#f7ebcf', b: '#cfae7c', c: '#ffffff', t: '#2fa99c', tb: '#1c7a73', e: '#0c3a40', g: '#eafffb' },
    8: { a: '#5a4c5e', b: '#352b3b', c: '#9a879c', t: '#e9502f', tb: '#a8301a', e: '#1a0f16', g: '#ffb08f' },
  };
  const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const BASE = [['M18 91Q17 81 28 79L72 79Q83 81 82 91Z', 'a'], ['M27 80L31 72L69 72L73 80Z', 't']];
  const COL = ['M32 52Q50 43 68 52Q50 61 32 52Z', 't'];
  const SH = {
    1: { p: [['M33 73Q45 62 43 50L57 50Q55 62 67 73Z', 'a'], ['M34 52Q50 45 66 52Q50 59 34 52Z', 't'], [circ(50, 33, 18), 'a']], e: [43, 57, 34] },
    2: { p: [['M30 73Q31 60 43 53Q35 53 30 58Q21 61 17 52Q16 46 25 38Q32 23 43 19L41 7L54 16Q75 21 78 46Q79 62 71 73Z', 'a'], ['M53 16Q75 21 78 46Q79 62 71 73L61 73Q68 56 64 43Q60 28 48 21Z', 't']], e: [39, null, 34], n: [[23, 50]] },
    3: { p: [['M32 73Q45 63 42 51L58 51Q55 63 68 73Z', 'a'], COL, ['M50 12Q76 30 67 46Q59 53 50 53Q41 53 33 46Q24 30 50 12Z', 'a'], [circ(50, 10, 5.5), 't']], e: [42, 58, 39], l: ['M55 19L64 31'] },
    4: { p: [['M31 73L36 39L64 39L69 73Z', 'a'], ['M25 14L38 14L38 22L44.5 22L44.5 14L55.5 14L55.5 22L62 22L62 14L75 14L72 40L28 40Z', 'a'], ['M28 40L29 34L71 34L72 40Z', 't']], e: [42, 58, 28], d: ['M43 73L43 60Q50 50 57 60L57 73Z'] },
    5: { p: [['M30 73Q44 62 40 50L60 50Q56 62 70 73Z', 'a'], COL, ['M28 49L17 22L34 33L38 12L50 30L62 12L66 33L83 22L72 49Q50 57 28 49Z', 'a'], [circ(17, 21, 5), 't'], [circ(38, 11, 5), 't'], [circ(62, 11, 5), 't'], [circ(83, 21, 5), 't']], e: [42, 58, 42] },
    6: { p: [['M29 73Q42 62 38 52L62 52Q58 62 71 73Z', 'a'], COL, ['M45.500 3L54.500 3L54.500 10L62 10L62 18L54.500 18L54.500 32L45.500 32L45.500 18L38 18L38 10L45.500 10Z', 't'], ['M29 50Q17 33 31 27Q44 23 50 34Q56 23 69 27Q83 33 71 50Q50 58 29 50Z', 'a']], e: [41, 59, 42] },
  };
  function piece(g, p, s) { // rysuje figurę w kwadracie s x s
    const c = PAL[p & 8], d = SH[p & 7], all = [...BASE, ...d.p].map(([q, k]) => [new Path2D(q), k]);
    g.save(); g.scale(s / 100, s / 100); g.lineJoin = g.lineCap = 'round';
    if (p & 8) { g.strokeStyle = '#f7ebcf'; g.lineWidth = 11; for (const [q] of all) g.stroke(q); }
    g.strokeStyle = INK; g.lineWidth = 7.5; for (const [q] of all) g.stroke(q);
    for (const [q, k] of all) {
      g.save(); g.clip(q);
      g.fillStyle = c[k]; g.fillRect(0, 0, 100, 100);
      g.fillStyle = k === 't' ? c.tb : c.b; g.beginPath(); g.moveTo(58, 0); g.quadraticCurveTo(66, 45, 54, 100); g.lineTo(100, 100); g.lineTo(100, 0); g.fill();
      g.translate(3.2, 3); g.strokeStyle = k === 't' ? '#ffffff88' : c.c; g.lineWidth = 3; g.globalAlpha = .75; g.stroke(q); g.restore();
      g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(q);
    }
    g.fillStyle = c.e; for (const q of d.d || []) g.fill(new Path2D(q));
    g.strokeStyle = INK; g.lineWidth = 4; for (const q of d.l || []) g.stroke(new Path2D(q));
    for (const x of d.e.slice(0, 2)) if (x !== null) { g.fillStyle = INK; g.beginPath(); g.ellipse(x, d.e[2], 4.6, 5.6, 0, 0, 7); g.fill(); g.fillStyle = c.g; g.beginPath(); g.ellipse(x - .8, d.e[2] - 1, 2.3, 3, 0, 0, 7); g.fill(); }
    for (const [x, y] of d.n || []) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    g.restore();
  }
  const mkc = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function sprite(p, px, tint) {
    const c = mkc(px), g = c.getContext('2d'); piece(g, p, px);
    if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, px, px); }
    return c;
  }
  const url = {};
  const img = p => url[p] || (url[p] = sprite(p, 120).toDataURL());
  // plansza: rama + kamienne pola; zwraca obraz o boku w px
  function board(w, pad, cell) {
    const c = mkc(w), g = c.getContext('2d'); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, w, w, pad * 1.1); g.fill();
    g.fillStyle = '#1d525b'; g.beginPath(); g.roundRect(w * .004, w * .004, w * .992, w * .988, pad); g.fill();
    g.fillStyle = '#2f747a'; g.fillRect(pad, w * .006, w - 2 * pad, w * .006);
    g.fillStyle = '#ff5f40'; for (const [x, y] of [[pad / 2, pad / 2], [w - pad / 2, pad / 2], [pad / 2, w - pad / 2], [w - pad / 2, w - pad / 2]]) { g.beginPath(); g.arc(x, y, pad * .24, 0, 7); g.fill(); }
    g.fillStyle = INK; g.fillRect(pad - 2, pad - 2, w - 2 * pad + 4, w - 2 * pad + 4);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const x = pad + f * cell, y = pad + r * cell, L = (r + f) % 2 === 0, q = cell * .012 + .5, z = cell - 2 * q;
      g.save(); g.translate(x + q, y + q); g.beginPath(); g.roundRect(0, 0, z, z, cell * .05); g.clip();
      g.fillStyle = L ? '#e6d6ad' : '#4b8f8b'; g.fillRect(0, 0, z, z);
      for (let i = 0; i < 5; i++) { g.fillStyle = L ? (i % 2 ? '#dcc997' : '#efe2c0') : (i % 2 ? '#428380' : '#569b96'); g.globalAlpha = .6; g.beginPath(); g.ellipse(R() * z, R() * z, z * (.08 + R() * .22), z * (.04 + R() * .12), R() * 3, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = L ? '#f6ebcd' : '#68aca5'; g.fillRect(0, 0, z, z * .045); g.fillStyle = L ? '#bfa775' : '#2e6a69'; g.fillRect(0, z * .95, z, z * .06);
      if (R() < .3) { g.strokeStyle = L ? '#b79f6e' : '#2e6a69'; g.lineWidth = Math.max(1, cell * .018); g.beginPath(); let a = R() * z, b = R() < .5 ? 0 : z; g.moveTo(a, b); for (let i = 0; i < 3; i++) { a += (R() - .5) * z * .3; b += (b > z / 2 ? -1 : 1) * z * .12; g.lineTo(a, b); } g.stroke(); }
      g.restore();
    }
    return c;
  }
  return { piece, sprite, img, board, mkc, INK, PAL };
})();
