/* Кіт Бемоль і кімната: усе намальовано кодом, піксель за пікселем. */
(function (root) {
  'use strict';
  const PAL = { o: '#2a1420', g: '#f09a44', d: '#c8682a', w: '#ffe9c9', e: '#2a1420', p: '#ff8f86', l: '#8fe08a', r: '#e2483d', y: '#ffcf4a', W: '#ffffff', b: '#7fa2ff' };
  const COLD = { ...PAL, g: '#9fb4e8', d: '#6f86c9', w: '#e6eeff', p: '#c9b8e8', o: '#1d1a3c', e: '#1d1a3c' };
  const SPR = {
    sit: [
      '..oo.......oo.....',
      '..ogo.....ogo.....',
      '..oggo...oggo.....',
      '..ogggoooggpo.....',
      '..oggdgdgdggo.....',
      '.ogggggdgggggo....',
      '.oggegggggeggo....',
      '.oggegggggeggo....',
      '.ogggwwpwwgggo....',
      '..ogwwwowwwgo..oo.',
      '...ogwwwwwgo..oggo',
      '...oogggggoo..oddo',
      '..ogggwwwggdo.oggo',
      '..oggwwwwwggo.oggo',
      '..oggwwwwwgdoooggo',
      '..ogggwwwggggggdo.',
      '..owwogggowwoooo..',
      '...oo.ooo.oo......'],
    happy: { 6: '.oggogogogoggo....'.replace('ogogogo', 'gogggog'), 7: '.ogogogggogogo....' },
    blink: { 6: '.ogggggggggggo....', 7: '.oggooggooggggo...'.slice(0, 18) },
    jump: [
      '.................oo..o..',
      '................ogo.ogo.',
      '................oggogggo',
      '.oo.............oggggego',
      'oggo.........ooogggggggp',
      '.oggo.....oooggdggggwwwo',
      '..oggoooooggdgggdggggwo.',
      '...ogggdgggdggggggooooo.',
      '....oggggggggwwgggggo...',
      '...oggggowwwwwoogggggoo.',
      '..ogggoo.ooooo...oogggwo',
      '.ogwoo..............oooo',
      '..oo....................'],
    sleep: [
      '........................',
      '.....oo....oo...........',
      '.....ogo..ogoooooo......',
      '.....ogggggggggdggoo....',
      '....oggdgdgggggdgggdo...',
      '....ogggggggdggggggdgo..',
      '...oogoogoogggdggggggo..',
      '...oggwwpwwgggggggdggo..',
      '...oggwwwwwggoooogggggo.',
      '....ooggggggogggggggdgo.',
      '......ooooooooooooooooo.']
  };
  SPR.happy[6] = '.ogggogggoggggo...'.slice(0, 18);
  function frame(name) {
    if (Array.isArray(SPR[name])) return SPR[name];
    const f = SPR.sit.slice(); for (const k in SPR[name]) f[k] = SPR[name][k]; return f;
  }
  // очі happy/blink малюємо поверх, щоб лишалися симетричними
  const EYES = { sit: [[4, 6], [4, 7], [10, 6], [10, 7]], blink: [[3, 7], [4, 7], [5, 7], [9, 7], [10, 7], [11, 7]], happy: [[3, 7], [4, 6], [5, 7], [9, 7], [10, 6], [11, 7]], cold: [[4, 7], [10, 7], [3, 6], [11, 6]] };
  function draw(ctx, name, x, y, o = {}) {
    const pal = o.cold ? COLD : PAL, base = EYES[name] ? 'sit' : name, rows = SPR[base];
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { let c = r[i]; if (c === '.') continue; if (base === 'sit' && c === 'e') c = 'g'; ctx.fillStyle = pal[c]; ctx.fillRect(x + (o.flip ? r.length - 1 - i : i), y + j, 1, 1); } });
    if (base === 'sit') { ctx.fillStyle = pal.e; for (const [a, b] of EYES[name]) ctx.fillRect(x + (o.flip ? 17 - a : a), y + b, 1, 1); if (name === 'sit') { ctx.fillStyle = '#fff'; } }
    if (o.bow) { ctx.fillStyle = PAL.r; [[5, 11], [6, 11], [8, 11], [9, 11], [5, 12], [9, 12], [7, 11]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 1, 1)); ctx.fillStyle = '#8f1f2a'; ctx.fillRect(x + 7, y + 11, 1, 1); }
  }
  function toCanvas(name, o = {}) {
    const base = EYES[name] ? SPR.sit : SPR[name], c = document.createElement('canvas'); c.width = Math.max(...base.map(r => r.length)); c.height = base.length; draw(c.getContext('2d'), name, 0, 0, o); return c;
  }

  /* Кімната: вечір, сніг за вікном, старе піаніно, телефон на пюпітрі, кіт зверху */
  function room(canvas) {
    const W = canvas.width = 196, H = canvas.height = 150, c = canvas.getContext('2d'), R = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, winter = [11, 0].includes(new Date().getMonth());
    const flakes = Array.from({ length: 26 }, (_, i) => [((i * 37) % 47), (i * 53) % 62, 0.12 + (i % 4) * 0.05]);
    let t = 0, raf = 0, last = 0;
    function paint() {
      R('#33234f', 0, 0, W, H);                                   // стіна
      for (let x = 6; x < W; x += 14) for (let y = 6 + ((x / 14 | 0) % 2) * 7; y < 112; y += 14) { R('#3b2a5a', x, y, 1, 1); R('#3b2a5a', x - 1, y + 1, 3, 1); R('#3b2a5a', x, y + 2, 1, 1); }
      R('#1b1330', 0, 122, W, 28); R('#251a40', 0, 122, W, 1); for (let x = -8; x < W; x += 31) { R('#150e27', x, 123, 1, 27); } R('#150e27', 0, 134, W, 1);
      R('#4a3470', 0, 116, W, 6); R('#5b4386', 0, 116, W, 1);
      // вікно
      R('#1a1232', 8, 16, 55, 70); R('#8a5a3a', 7, 15, 55, 69); R('#b07a4e', 7, 15, 55, 1); R('#b07a4e', 7, 15, 1, 69);
      R('#141034', 11, 19, 47, 61);
      R('#f7ecc8', 43, 25, 7, 7); R('#141034', 43, 25, 1, 1); R('#141034', 49, 25, 1, 1); R('#141034', 43, 31, 1, 1); R('#141034', 49, 31, 1, 1); R('#141034', 41, 24, 5, 5);
      for (const [x, y] of [[16, 26], [27, 22], [22, 36], [53, 40], [35, 31]]) R('#7a78b8', x, y, 1, 1);
      R('#241c50', 11, 58, 47, 22); R('#241c50', 16, 52, 10, 8); R('#241c50', 38, 49, 12, 10); R('#dfe4ff', 15, 51, 12, 2); R('#dfe4ff', 37, 48, 14, 2);
      R('#ffcf6a', 19, 60, 3, 4); R('#ffcf6a', 42, 56, 3, 4); R('#ffcf6a', 46, 56, 2, 4); R('#e9ecff', 11, 72, 47, 8); R('#c5ccf5', 11, 76, 47, 4);
      R('#2f5a4a', 30, 60, 5, 3); R('#2f5a4a', 29, 63, 7, 4); R('#2f5a4a', 28, 67, 9, 5); R('#e9ecff', 31, 59, 3, 1);
      for (const f of flakes) R(f[2] > 0.2 ? '#ffffff' : '#b9c0ee', 11 + ((f[0] + Math.sin(t / 40 + f[1]) * 2 + 47) % 47), 19 + f[1], 1, 1);
      R('#8a5a3a', 33, 19, 3, 61); R('#8a5a3a', 11, 45, 47, 3); R('#b07a4e', 33, 19, 1, 61);
      R('#e9ecff', 11, 78, 22, 2); R('#e9ecff', 36, 77, 22, 3);
      R('#6e432b', 4, 84, 61, 5); R('#b07a4e', 4, 84, 61, 1);
      R('#c25a3c', 12, 76, 8, 8); R('#d9704c', 11, 75, 10, 2); R('#3f7a55', 14, 67, 1, 8); R('#4f9468', 11, 68, 3, 3); R('#4f9468', 15, 65, 4, 3); R('#4f9468', 16, 70, 4, 2); // вазон
      // лампа: світло двома пласкими тонами
      R('#40305f', 146, 6, 50, 110); R('#4d3b70', 156, 14, 40, 90);
      R('#c79a54', 178, 40, 2, 82); R('#8a6636', 172, 120, 14, 3); R('#ffdf9a', 168, 24, 22, 3); for (let i = 0; i < 16; i++) R(i % 5 ? '#ffc873' : '#f4b45a', 171 - i * 0.42, 24 + i, 16 + i * 0.84, 1); R('#fff1c4', 165, 40, 28, 1);
      // піаніно
      R('#150e27', 70, 126, 104, 5);
      R('#5b2a22', 74, 46, 92, 80); R('#7b3b2c', 74, 46, 92, 2); R('#a35a3e', 71, 43, 98, 4); R('#c47a54', 71, 43, 98, 1); R('#3f1a1a', 71, 47, 98, 1);
      R('#6b3226', 78, 51, 84, 24); R('#4a201c', 78, 51, 84, 1); R('#4a201c', 78, 51, 1, 24); R('#8a4634', 78, 74, 84, 1);
      R('#7b3b2c', 83, 55, 17, 16); R('#7b3b2c', 140, 55, 17, 16); for (const x of [83, 140]) { R('#4a201c', x, 55, 17, 1); R('#d9a441', x + 7, 60, 3, 1); R('#d9a441', x + 8, 58, 1, 6); R('#d9a441', x + 6, 63, 5, 1); }
      R('#8a4634', 102, 72, 36, 2); R('#150e27', 113, 53, 13, 20); R('#ff6a3a', 114, 54, 11, 18); R('#ffe9c9', 114, 66, 11, 6); for (let i = 1; i < 4; i++) R('#2a1420', 114 + i * 3 - 1, 66, 1, 6); R('#ffcf4a', 117 + Math.round(Math.sin(t / 30) * 2), 58, 3, 3);
      R('#3f1a1a', 74, 77, 92, 9); R('#a3283c', 76, 84, 88, 2); R('#8a4634', 68, 95, 104, 4); R('#c47a54', 68, 95, 104, 1); R('#3f1a1a', 70, 99, 100, 2);
      R('#fff3dc', 76, 86, 88, 9); R('#d8c4a4', 76, 93, 88, 2); for (let i = 0; i <= 22; i++) R('#bfa98a', 76 + i * 4, 86, 1, 9);
      for (let i = 0; i < 22; i++) if (![2, 6].includes(i % 7)) R('#1b0f18', 79 + i * 4, 86, 2, 5);
      R('#7b3b2c', 68, 86, 6, 13); R('#7b3b2c', 166, 86, 6, 13); R('#a35a3e', 68, 86, 6, 1); R('#a35a3e', 166, 86, 6, 1);
      R('#4a201c', 80, 102, 80, 18); R('#5b2a22', 82, 104, 76, 14); R('#7b3b2c', 69, 101, 5, 25); R('#7b3b2c', 166, 101, 5, 25); R('#d9a441', 113, 121, 4, 3); R('#d9a441', 121, 121, 4, 3);
      // нагріті клавіші
      const hot = Math.floor(t / 45) % 4, seq = [13, 12, 13, 11][hot]; R('#ff5b2e', 77 + seq * 4, 86, 3, 7); R('#1b0f18', 79 + seq * 4, 86, [2, 6].includes(seq % 7) ? 0 : 2, 5); if ([2, 6].includes(seq % 7)) R('#bfa98a', 80 + seq * 4, 86, 1, 9);
      // стілець
      R('#2a1420', 104, 116, 32, 2); R('#a3283c', 103, 110, 34, 6); R('#c7405a', 103, 110, 34, 2); R('#4a201c', 106, 118, 3, 16); R('#4a201c', 131, 118, 3, 16);
      // гірлянда
      if (winter) { const cs = ['#ff5b2e', '#ffcf4a', '#7fd9a0', '#7fa2ff', '#ff8fc0']; let px = 72, py = 47; for (let i = 0; i <= 24; i++) { const x = 72 + i * 4, y = 47 + Math.round(Math.abs(Math.sin(i / 24 * Math.PI * 4)) * 4); R('#2f5a4a', px, Math.min(py, y), 4, 1); if (i % 2) { const on = (Math.floor(t / 28) + i) % 3; R(on ? cs[(i >> 1) % 5] : '#5a4a6a', x, y + 1, 2, 2); } px = x; py = y; } }
      // лаплама: книжки й кіт
      R('#4a78a8', 78, 38, 18, 5); R('#6f9cc8', 78, 38, 18, 1); R('#c25a3c', 80, 34, 15, 4); R('#e07a55', 80, 34, 15, 1);
      const br = Math.floor(t / 60) % 7; draw(c, br === 3 ? 'blink' : 'sit', 128, 25);
      const sw = Math.round(Math.sin(t / 26) * 2);              // хвіст
      R('#33234f', 142, 34, 4, 8); R('#2a1420', 141, 41, 5, 2); for (let i = 0; i < 12; i++) { const x = 144 + Math.round(sw * i / 12), y = 42 + i; R('#2a1420', x - 1, y, 5, 1); R(i % 4 === 2 ? '#c8682a' : '#f09a44', x, y, 3, 1); } R('#ffe9c9', 144 + sw, 54, 3, 2);
    }
    function tick(now) { raf = requestAnimationFrame(tick); if (now - last < 33) return; last = now; t += 2; for (const f of flakes) { f[1] += f[2] * 2; if (f[1] > 60) f[1] = 0; } paint(); }
    paint(); return { start() { if (!raf && !calm) raf = requestAnimationFrame(tick); }, stop() { cancelAnimationFrame(raf); raf = 0; } };
  }
  root.Cat = { draw, toCanvas, room, SPR };
})(window);
