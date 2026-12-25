/* Вухо: впізнає удар по клавіші піаніно в потоці з мікрофона.
   Ідея: шукаємо не «яка нота звучить», а «що з'явилося після удару».
   Спектр ПІСЛЯ удару мінус спектр ДО нього = лише нова нота, навіть якщо попередні ще дзвенять. */
(function (root) {
  'use strict';

  class FFT {
    constructor(n) {
      this.n = n;
      this.re = new Float32Array(n); this.im = new Float32Array(n);
      this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
      for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = Math.sin(2 * Math.PI * i / n); }
      this.rev = new Uint32Array(n);
      const bits = Math.log2(n);
      for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
    }
    // амплітудний спектр: src — зріз, win — вікно тієї ж довжини; решта доповнюється нулями
    mag(src, win, out) {
      const { n, re, im, rev, cos, sin } = this;
      re.fill(0); im.fill(0);
      for (let i = 0; i < win.length; i++) re[rev[i]] = src[i] * win[i];
      for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1, step = n / size;
        for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const tr = re[b] * cos[k] + im[b] * sin[k], ti = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
      for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]);
      return out;
    }
  }
  const hann = n => { const w = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) s += w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)); for (let i = 0; i < n; i++) w[i] *= 2 / s; return w; };

  const WEAK = [0.3, 0.6];                      // «удар у клавішу, що дзвенить»: частка нового в спектрі й поріг довіри до очікуваного
  const LO = 36, HI = 96;                       // C2 … C7
  const WN = [1, 0.9, 0.75, 0.6, 0.45, 0.35, 0.28, 0.2];

  class PianoEar {
    constructor(sampleRate, onNote) {
      this.sr = sampleRate; this.onNote = onNote || (() => {});
      const k = sampleRate > 30000 ? 1 : 0.5;
      this.hop = 512 * k;
      this.fluxN = 2048 * k; this.pitchN = 4096 * k; this.padN = this.pitchN * 4;
      this.ring = new Float32Array(32768); this.total = 0;
      this.fftS = new FFT(this.fluxN); this.winS = hann(this.fluxN);
      this.fftL = new FFT(this.padN); this.winL = hann(this.pitchN);
      this.cur = new Float32Array(this.fluxN / 2);
      this.hist = [0, 1, 2].map(() => new Float32Array(this.fluxN / 2)); this.hi = 0;
      this.tmpS = new Float32Array(this.fluxN); this.tmpL = new Float32Array(this.pitchN);
      this.A = new Float32Array(this.padN / 2); this.B = new Float32Array(this.padN / 2); this.D = new Float32Array(this.padN / 2);
      this.flux = []; this.acc = 0; this.pending = null; this.lastOnset = -1e9;
      this.tune = 0;            // зсув строю в півтонах (−0.4 = на 40 центів нижче)
      this.floor = 1e-4;        // шумова підлога
      this.level = 0;
      this.enabled = true;
    }
    reset() { this.pending = null; this.flux.length = 0; this.lastOnset = this.total; }
    push(samples) {
      const R = this.ring, M = R.length - 1;
      for (let i = 0; i < samples.length; i++) {
        R[this.total & M] = samples[i]; this.total++;
        if (++this.acc >= this.hop) { this.acc = 0; if (this.total > this.fluxN) this._step(); }
      }
    }
    _slice(end, n, out) { const R = this.ring, M = R.length - 1; for (let i = 0, p = end - n; i < n; i++, p++) out[i] = p < 0 ? 0 : R[p & M]; return out; }

    _step() {
      this._slice(this.total, this.fluxN, this.tmpS);
      let e = 0; for (let i = this.fluxN - this.hop; i < this.fluxN; i++) e += this.tmpS[i] * this.tmpS[i];
      const rms = Math.sqrt(e / this.hop); this.level = rms;
      this._noise(rms);
      const cur = this.fftS.mag(this.tmpS, this.winS, this.cur), old = this.hist[this.hi];
      const lo = Math.floor(90 * this.fluxN / this.sr), hi = Math.floor(4200 * this.fluxN / this.sr);
      const g = 1 / Math.max(this.floor * 0.12, 2e-6);
      let f = 0; for (let i = lo; i < hi; i++) { const d = Math.log1p(g * cur[i]) - Math.log1p(g * old[i]); if (d > 0) f += d; }
      f /= hi - lo;
      old.set(cur); this.hi = (this.hi + 1) % this.hist.length;
      const F = this.flux; F.push(f); if (F.length > 40) F.shift();
      const sorted = F.slice(0, -1).sort((a, b) => a - b), med = sorted.length ? sorted[sorted.length >> 1] : 0;
      const prev = F[F.length - 2] || 0;
      const since = (this.total - this.lastOnset) / this.sr;
      const thr = Math.max(0.16, med * 1.7 + 0.1);
      if (this.enabled && !this.pending && f > thr && f > prev && since > 0.09 && rms > Math.max(this.floor * 1.25, 0.0006)) {
        // удар: запам'ятовуємо спектр безпосередньо до нього
        const at = this.total - this.hop * 2;
        this._slice(at, this.pitchN, this.tmpL); this.fftL.mag(this.tmpL, this.winL, this.B);
        this.pending = { at, due: at + this.pitchN + this.hop, flux: f };
        this.lastOnset = this.total;
      }
      if (this.pending && this.total >= this.pending.due) {
        const p = this.pending; this.pending = null;
        if (!this.enabled) return;
        const r = this._analyse(); if (r) { r.time = p.at / this.sr; r.flux = p.flux; this.onNote(r); }
      }
    }

    // шумова підлога = найтихіша мить за останні ~20 с (музика її не піднімає)
    _noise(rms) {
      this.sm = this.sm === undefined ? rms : this.sm * 0.8 + rms * 0.2;
      const N = this.mins || (this.mins = []), per = Math.round(this.sr / this.hop * 2);
      if (!this.nc) { N.push(this.sm); if (N.length > 10) N.shift(); this.nc = per; }
      this.nc--; if (this.sm < N[N.length - 1]) N[N.length - 1] = this.sm;
      this.floor = Math.min(0.02, Math.max(2e-5, Math.min(...N)));
    }
    _analyse() {
      this._slice(this.total, this.pitchN, this.tmpL);
      const { A, B, D } = this; this.fftL.mag(this.tmpL, this.winL, A);
      const kHz = this.padN / this.sr, top = Math.min(D.length - 2, Math.floor(5200 * kHz));
      let max = 0, all = 0;
      for (let i = 0; i < top; i++) { const d = A[i] - B[i] * 0.95; D[i] = d > 0 ? d : 0; if (D[i] > max) max = D[i]; if (A[i] > all) all = A[i]; }
      const weak = max < all * WEAK[0];   // удар був, а нового в спектрі мало: б'ють клавішу, яка ще дзвенить (педаль)
      if (max < Math.max(this.floor * 0.35, 1.5e-5)) return null;
      const sal = this.salience(D, max);
      let best = LO; for (let m = LO; m <= HI; m++) if (sal[m] > sal[best]) best = m;
      const clarity = this.explained(D, best, top);
      if (clarity < 0.2 && !weak) return null;
      return { weak, midi: best, sal, best: sal[best], clarity, cents: this.deviation(D, best), glide: this.glide(D, best), level: max };
    }
    partial(m, n) { const f0 = 440 * Math.pow(2, (m - 69 + this.tune) / 12); return n * f0 * Math.sqrt(1 + 0.0004 * n * n); }
    peak(D, f, cents) {
      const k = this.padN / this.sr, w = Math.max(2, f * k * (Math.pow(2, cents / 1200) - 1));
      const a = Math.max(1, Math.round(f * k - w)), b = Math.min(D.length - 2, Math.round(f * k + w));
      let v = 0, at = a; for (let i = a; i <= b; i++) if (D[i] > v) { v = D[i]; at = i; }
      // край вікна — це схил чужого піка, а не власний пік
      if ((at === a && D[a - 1] > v) || (at === b && D[b + 1] > v)) return { v: v * 0.25, at };
      return { v, at };
    }
    salience(D, max) {
      const sal = new Float32Array(HI + 1), c = v => Math.sqrt(v / max);
      for (let m = LO; m <= HI; m++) {
        let s = 0, w = 0, odd = 0, even = 0;
        for (let n = 1; n <= WN.length; n++) {
          const f = this.partial(m, n); if (f > 5000) break;
          const v = c(this.peak(D, f, 32).v); s += WN[n - 1] * v; w += WN[n - 1];
          if (n <= 6) (n % 2 ? (odd += v) : (even += v));
        }
        s /= Math.pow(w, 0.75);
        // «привид» октавою нижче має лише парні обертони
        const cnt = this.partial(m, 5) < 5000 ? 1 : 0.6;
        if (cnt === 1 && odd < even * 0.5) s *= 0.55 + 0.45 * (odd / (even * 0.5 + 1e-9));
        sal[m] = s;
      }
      return sal;
    }
    explained(D, m, top) {
      let all = 0; for (let i = 20; i < top; i++) all += D[i] * D[i];
      let got = 0; const k = this.padN / this.sr, hw = 9;
      for (let n = 1; n <= 10; n++) { const f = this.partial(m, n); if (f > 5000) break; const c = this.peak(D, f, 40).at; for (let i = Math.max(0, c - hw); i <= c + hw && i < top; i++) got += D[i] * D[i]; }
      return got / (all + 1e-20);
    }
    // ковзання: наскільки (у центах) висота попливла від початку до кінця вікна. Струна ≈ 0, голос — десятки
    glide(D, m) {
      let bf = 0, bv = 0;
      for (let n = 1; n <= 8; n++) { const f = this.partial(m, n); if (f < 250 || f > 3500) continue; const p = this.peak(D, f, 50), v = p.v * Math.sqrt(n); if (v > bv) { bv = v; bf = p.at * this.sr / this.padN; } }
      if (!bf) return 0;
      const h = this.pitchN / 2, at = q => {
        this._slice(this.total - q, h, this.tmpS); let best = 0, bw = 0;
        for (let c = -70; c <= 70; c += 5) { // Герцель навколо обертона
          const w = 2 * Math.PI * bf * Math.pow(2, c / 1200) / this.sr, k = 2 * Math.cos(w); let a = 0, b = 0;
          for (let i = 0; i < h; i++) { const t = this.tmpS[i] * this.winS[i] + k * a - b; b = a; a = t; }
          const e = a * a + b * b - k * a * b; if (e > bw) { bw = e; best = c; }
        }
        return best;
      };
      return Math.abs(at(0) - at(h));
    }
    deviation(D, m) {
      const xs = [];
      for (let n = 1; n <= 4; n++) {
        const f = this.partial(m, n), p = this.peak(D, f, 60), i = p.at;
        const a = D[i - 1], b = D[i], c = D[i + 1], den = a - 2 * b + c, x = den ? i + 0.5 * (a - c) / den : i;
        if (p.v > 0) xs.push([1200 * Math.log2(x * this.sr / this.padN / f), p.v]);
      }
      if (!xs.length) return 0;
      xs.sort((a, b) => a[0] - b[0]); let w = 0; const W = xs.reduce((s, x) => s + x[1], 0);
      for (const x of xs) { w += x[1]; if (w >= W / 2) return x[0]; }
      return 0;
    }
  }

  /* Суддя: що означає почуте, якщо ми знаємо, чого чекаємо.
     Мелодія звіряється за назвою клавіші (октава не важлива), тому октавні помилки слуху не шкодять. */
  const pcOf = m => ((m % 12) + 12) % 12;
  function judge(ev, expected, cents = 0) {
    if (ev.glide > 60 && Math.abs(ev.cents - cents) > 25) return [];   // схоже на голос
    const fold = pc => { let v = 0; for (let m = LO; m <= HI; m++) if (pcOf(m) === pc && ev.sal[m] > v) v = ev.sal[m]; return v; };
    const need = ev.weak ? WEAK[1] : expected.length > 1 ? judge.chord : judge.single;
    return expected.filter(m => pcOf(m) === pcOf(ev.midi) || Math.max(ev.sal[m] || 0, fold(pcOf(m)) * 0.9) >= ev.best * need);
  }
  judge.chord = 0.52; judge.single = 0.88;
  // чи варто вважати почуте помилкою гравця (а не розмовою, стуком чи скрипом)
  const sure = (ev, cents = 0) => !ev.weak && ev.glide <= 40 && ev.clarity > 0.5 && ev.best > 0.4 && Math.abs(ev.cents - cents) < 30;

  /* Іде за людиною нотами. ev — події пісні (e.m — клавіші разом, e.t — чверть), h — почуте: { time, sure, hits(клавіші) }.
     В уроці чекає на кожну ноту. На сцені (stage) не зупиняє музику: пропущене минає, а якщо відстав — наздоганяє за двома останніми звуками. */
  class Follower {
    constructor(ev, stage) { this.ev = ev; this.stage = !!stage; this.i = 0; this.pend = ev[0].m.slice(); this.prev = null; this.okPc = -1; this.okAt = -9; this.log = []; this.miss = 0; this.off = 0; }
    get done() { return this.i >= this.ev.length; }
    go(k) { this.i = k; this.pend = this.done ? [] : this.ev[k].m.slice(); }
    // секунд на чверть за останніми влучаннями
    tempo() { const L = this.log.slice(-7), r = []; for (let k = 1; k < L.length; k++) if (L[k][0] > L[k - 1][0]) r.push((L[k][1] - L[k - 1][1]) / (L[k][0] - L[k - 1][0])); return r.length < 2 ? 0 : r.sort((a, b) => a - b)[r.length >> 1]; }
    steady() { const L = this.log.slice(-6), q = this.tempo(); if (L.length < 5 || !q) return false; for (let k = 1; k < L.length; k++) if (Math.abs((L[k][1] - L[k - 1][1]) / ((L[k][0] - L[k - 1][0]) * q) - 1) > .28) return false; return true; }
    feed(h) {
      const { ev } = this, out = { skip: [], hits: [], at: -1, wrong: false, full: false }, top = k => Math.max(...ev[k].m); if (this.done) return out;
      let hits = h.hits(this.pend);
      if (!hits.length) {
        const part = this.pend.length < ev[this.i].m.length; let to = -1;
        if (ev[this.i + 1] && (part || (this.stage && (h.sure || h.firm))) && h.hits([top(this.i + 1)]).length) to = this.i + 1;
        else if (this.stage && (h.sure || h.firm) && this.off && this.prev && h.time - this.prev.time < 4) for (let k = this.i + 2; k <= this.i + 7 && k < ev.length; k++) if (h.hits([top(k)]).length && ev[k - 1].m.some(m => this.prev.hits([m]).length)) { to = k; break; }
        if (to > 0) { // чи пасує пауза до темпу: тоді ноту зіграно, це ми недочули
          const q = this.tempo(), last = this.log[this.log.length - 1], fits = !this.miss && q && last && Math.abs((h.time - last[1]) / ((ev[to].t - last[0]) * q) - 1) < .33;
          for (let k = this.i; k < to; k++) out.skip.push({ i: k, part: k === this.i && part, heard: !!fits, left: k === this.i ? this.pend.slice() : ev[k].m.slice() }); this.go(to); hits = h.hits(this.pend);
        }
      }
      // та сама клавіша кілька разів поспіль: якщо за рівного темпу минуло часу на дві, одну ми недочули
      else if (this.stage && ev[this.i + 1] && this.pend.length === ev[this.i].m.length && ev[this.i + 1].r && ev[this.i].r && ev[this.i + 1].r.m === ev[this.i].r.m && this.steady()) {
        const q = this.tempo(), last = this.log[this.log.length - 1], at = last[0] + (h.time - last[1]) / q, a = ev[this.i].t, b = ev[this.i + 1].t; if (Math.abs(at - b) < (b - a) * .3 && at - a > (b - a) * .7) { out.skip.push({ i: this.i, part: false, heard: true, left: this.pend.slice() }); this.go(this.i + 1); hits = h.hits(this.pend); }
      }
      this.prev = h;
      if (hits.length) {
        out.hits = hits; out.at = this.i; if (this.pend.length === ev[this.i].m.length) this.log.push([ev[this.i].t, h.time]); this.pend = this.pend.filter(m => !hits.includes(m)); this.okPc = pcOf(h.midi); this.okAt = h.time; this.miss = this.off = 0;
        if (!this.pend.length) { out.full = true; this.go(this.i + 1); } return out;
      }
      if (h.sure || h.firm) this.off++;
      if (!h.sure || h.time - this.okAt < .17 || (pcOf(h.midi) === this.okPc && h.time - this.okAt < .45)) return out;
      out.wrong = true; this.miss++; return out;
    }
  }

  // не скрип і не голос, хоч і не досить чітко, щоб дорікати
  const firm = ev => ev.glide <= 90 && Math.abs(ev.cents) < 32;
  root.earFirm = firm; root.Follower = Follower; root.PianoEar = PianoEar; root.earJudge = judge; root.earSure = sure; root.EarFFT = FFT;
})(typeof window !== 'undefined' ? window : globalThis);
