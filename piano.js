/* Рояль без жодного аудіофайлу: кожна струна рахується з обертонів.
   Рівні й швидкості згасання підігнано під виміри справжнього концертного рояля. Працює у фоновому потоці (Worker) або напряму. */
(function (root) {
  'use strict';
  const RATE = 24000;
  // скільки чути обертон залежно від частоти, дБ
  const ENV = [[60, -20], [100, -14], [140, -11], [210, -9], [270, -6], [380, -2], [450, -4], [540, -8], [760, -17], [1050, -28], [1500, -35], [2000, -42], [2500, -48], [3000, -52], [4000, -59], [5000, -66], [6500, -75], [9000, -92]];
  const level = f => { let i = 1; while (i < ENV.length - 1 && ENV[i][0] < f) i++; const [a, x] = ENV[i - 1], [b, y] = ENV[i], q = Math.log(f / a) / Math.log(b / a); return x + (y - x) * Math.min(1.4, Math.max(0, q)); };
  const rnd = seed => { let s = (seed * 2654435761) >>> 0; return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296); };

  function note(m) {
    const f0 = 440 * Math.pow(2, (m - 69) / 12), B = Math.exp(0.0926 * m - 13.64) + Math.exp(-0.0847 * m - 5.82), len = Math.round(RATE * Math.max(2.6, 5.2 - (m - 48) * 0.055)), y = new Float32Array(len), R = rnd(m + 11);
    const osc = (f, a, r1, r2, share, ph) => { // дві стадії згасання: швидка й довгий післязвук
      const w = 2 * Math.PI * f / RATE, k = 2 * Math.cos(w), d1 = Math.exp(-r1 / 8.686 / RATE), d2 = Math.exp(-r2 / 8.686 / RATE), n = Math.min(len, Math.ceil(RATE * Math.max(8, 78 + 20 * Math.log10(a)) / r2));
      let s1 = Math.sin(ph - w), s2 = Math.sin(ph - 2 * w), e1 = a * (1 - share), e2 = a * share;
      for (let i = 0; i < n; i++) { const s = k * s1 - s2; s2 = s1; s1 = s; y[i] += s * (e1 + e2); e1 *= d1; e2 *= d2; }
    };
    for (let n = 1; n <= 44; n++) {
      const f = n * f0 * Math.sqrt(1 + B * n * n); if (f > 9500) break;
      const db = level(f) + (n > 1 ? (R() - 0.5) * 9 - Math.max(0, m - 70) * 1.5 : 0) - (n === 8 ? 9 : 0), a = Math.pow(10, db / 20); if (db < -80) continue;
      const q = f / 1000, r1 = Math.min(95, 9 + 17 * Math.pow(q, 1.12)) * (0.85 + R() * 0.3), r2 = Math.min(r1 * 0.8, 3.4 + 3.6 * q), ph = R() * 0.6;
      const c = 0.35 + R() * 0.55; // струни одного хору трохи розходяться — звідси живе биття
      osc(f, a * 0.6, r1, r2, 0.26, ph); osc(f * Math.pow(2, c / 1200), a * 0.4, r1 * 1.15, r2 * 0.9, 0.34, ph + 0.1);
    }
    // молоточок: короткий глухий стук деки, тим помітніший, що вища нота
    const N = rnd(m * 7 + 3), K = 0.9 * Math.pow(10, level(f0) / 20) * Math.pow(2, (m - 60) / 26); let l1 = 0, l2 = 0, h = 0;
    for (let i = 0, L = Math.min(len, RATE * 0.22 | 0); i < L; i++) { l1 += 0.13 * ((N() * 2 - 1) - l1); l2 += 0.13 * (l1 - l2); h += 0.02 * (l2 - h); y[i] += (l2 - h) * 7.5 * K * Math.exp(-i / (RATE * 0.048)); }
    let pk = 0; for (let i = 0; i < len; i++) { y[i] *= Math.min(1, (i + 1) / (RATE * 0.0016)) * Math.min(1, (len - i) / (RATE * 0.4)); const v = Math.abs(y[i]); if (v > pk) pk = v; }
    const g = 0.8 / pk; for (let i = 0; i < len; i++) y[i] *= g; return y;
  }
  // зала: м'яка луна з ранніми відбиттями
  function hall(sec = 1.5, rate = RATE) { const n = rate * sec | 0, out = [new Float32Array(n), new Float32Array(n)]; out.forEach((y, ch) => { const R = rnd(ch * 97 + 5); let lp = 0; for (let i = 0; i < n; i++) { const t = i / rate, a = 0.55 - 0.42 * Math.min(1, t / sec); lp += a * ((R() * 2 - 1) - lp); y[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 4.6 / sec * 1.3) * Math.min(1, (t - 0.012) / 0.03); } for (const [ms, g] of [[13, 0.5], [21, -0.36], [34, 0.3], [47, -0.2]]) y[(ms + ch * 1.7) * rate / 1000 | 0] += g; let e = 0; for (const v of y) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= g; }); return out; }

  root.PianoVoice = { RATE, note, hall };
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) root.onmessage = e => { const y = note(e.data); root.postMessage([e.data, y], [y.buffer]); };
})(typeof self !== 'undefined' ? self : globalThis);
