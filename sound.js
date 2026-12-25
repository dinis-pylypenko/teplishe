/* Звук: рояль для показу й мікрофон. Поки людина грає, застосунок мовчить — звучить лише її піаніно. */
(function (root) {
  'use strict';
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const S = {
    ctx: null, out: null, cache: {}, stream: null, src: null, tap: null, ear: null, onNote: null, micOn: false, busy: false,

    init() {
      if (!this.ctx) {
        const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 5; lim.attack.value = .004; lim.connect(c.destination);
        this.out = c.createGain(); this.out.gain.value = .95; this.out.connect(lim);
        try { const v = c.createConvolver(), w = c.createGain(), h = PianoVoice.hall(1.6, c.sampleRate), b = c.createBuffer(2, h[0].length, c.sampleRate); b.getChannelData(0).set(h[0]); b.getChannelData(1).set(h[1]); v.normalize = false; v.buffer = b; w.gain.value = .22; this.out.connect(v); v.connect(w); w.connect(lim); } catch (e) {}
      }
      try { if (IOS && !this.want && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // щоб беззвучний режим не глушив піаніно
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    keep_(m, y) { const b = this.ctx.createBuffer(1, y.length, PianoVoice.RATE); b.getChannelData(0).set(y); return this.cache[m] = b; },
    voice(m) { return this.cache[m] || this.keep_(m, PianoVoice.note(m)); },
    // рояль рахується у фоновому потоці, щоб екран не завмирав
    async prepare(ms) {
      this.init(); const need = [...new Set(ms)].filter(m => !this.cache[m]); if (!need.length) return;
      if (this.worker === undefined) { try { this.worker = new Worker('piano.js'); this.wait = {}; this.worker.onmessage = e => { const [m, y] = e.data; this.keep_(m, y); (this.wait[m] || []).forEach(f => f()); delete this.wait[m]; }; this.worker.onerror = () => { this.worker = null; Object.values(this.wait).flat().forEach(f => f()); this.wait = {}; }; } catch (e) { this.worker = null; } }
      if (this.worker) await Promise.race([Promise.all(need.map(m => new Promise(ok => { (this.wait[m] = this.wait[m] || []).push(ok); if (this.wait[m].length === 1) this.worker.postMessage(m); }))), new Promise(ok => setTimeout(ok, 6000))]);
      for (const m of need) if (!this.cache[m]) { this.voice(m); await new Promise(r => setTimeout(r)); }
    },
    // v — сила удару 0…1: тихі ноти ще й м'якші за тембром, як на справжньому інструменті
    note(m, at = 0, hold = 1, v = .7, bus) {
      this.init(); const c = this.ctx, t = Math.max(c.currentTime, bus ? at : c.currentTime + at), s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
      s.buffer = this.voice(m); f.type = 'highshelf'; f.frequency.value = 950; f.gain.value = (v - .62) * 20; const a = .13 + v * v * .68;
      g.gain.setValueAtTime(a, t); g.gain.setValueAtTime(a, t + hold); g.gain.setTargetAtTime(0, t + hold, .09);
      s.connect(f); f.connect(g); g.connect(bus || this.out); s.start(t); s.stop(t + hold + .7); return s;
    },

    /* Виконання пісні: подих між частинами, наростання, акценти, педаль.
       Повертає { pos() → чверті, stop(), done } */
    async perform(s, o = {}) {
      const R = o.R === false ? [] : s.R, L = o.L === false ? [] : s.L, from = o.from || 0; await this.prepare([...R, ...L].map(n => n.m)); if (o.gone && o.gone()) return null;
      const map = [[0, 0]], step = .25; let sec = 0; // темп: карта «чверті → секунди»
      for (let b = 0; b < s.len; b += step) { const left = s.len - b, i = s.secs.findIndex(x => b >= x.t && b < x.t + x.p.len), x = s.secs[i], end = x ? x.t + x.p.len - b : 9; let q = 60 / (o.bpm || s.bpm); if (left <= s.bar) q *= 1.12 + .55 * (1 - left / s.bar); else if (end <= 1) q *= 1.05; sec += step * q; map.push([b + step, sec]); }
      const toSec = b => { const i = Math.min(map.length - 2, Math.max(0, Math.floor(b / step))), [b0, t0] = map[i], [b1, t1] = map[i + 1]; return t0 + (t1 - t0) * (b - b0) / (b1 - b0); }, toBeat = t => { let i = 0; while (i < map.length - 2 && map[i + 1][1] <= t) i++; const [b0, t0] = map[i], [b1, t1] = map[i + 1]; return b0 + (b1 - b0) * (t - t0) / (t1 - t0); };
      const dyn = b => { const i = Math.max(0, s.secs.findIndex(x => b >= x.t && b < x.t + x.p.len)), x = s.secs[i], n = s.secs[i + 1], k = (b - x.t) / x.p.len; return n && k > .6 ? x.p.dyn + (n.p.dyn - x.p.dyn) * (k - .6) / .4 * .6 : x.p.dyn; };
      const pick = s.pick || 0, bar = b => pick + (Math.floor((b - pick + 1e-6) / s.bar) + 1) * s.bar, dry = s.pedal === 0, list = [];
      const add = (N, left) => N.forEach((n, i) => { const p = s.secs.find(x => n.t >= x.t && n.t < x.t + x.p.len).p, d = dyn(n.t), on = Math.abs((n.t - pick) % s.bar) < 1e-6 ? .05 : 0, nx = N[i + 1], v = Math.min(1, (left ? .3 + .42 * d : .36 + .56 * d) + on + Math.sin(i * 12.9 + n.m) * .025); const till = dry || p.dry ? n.t + n.d * .97 : left ? (nx ? nx.t : s.len) : Math.min(s.len, Math.max(n.t + n.d, bar(n.t))); list.push({ m: n.m, t: toSec(n.t) + Math.sin(i * 7.7 + n.m * 3) * .005 + (left ? .006 : 0), h: Math.max(.12, toSec(till) - toSec(n.t) + (dry || p.dry ? 0 : .08)), v }); });
      add(R, false); add(L, true); list.sort((a, b) => a.t - b.t); const c = this.init(), bus = c.createGain(); bus.connect(this.out);
      const t0 = c.currentTime + .12 - toSec(from), end = toSec(s.len) + .9; let i = list.findIndex(n => n.t >= toSec(from) - .02), dead = false, fin; if (i < 0) i = list.length; const done = new Promise(ok => fin = ok);
      const tick = () => { while (i < list.length && t0 + list[i].t < c.currentTime + 1.1) { const n = list[i++]; this.note(n.m, t0 + n.t, n.h, n.v, bus); } if (c.currentTime - t0 > end) stop(true); }, iv = setInterval(tick, 180); tick();
      const stop = ok => { if (dead) return; dead = true; clearInterval(iv); bus.gain.setTargetAtTime(0, c.currentTime, ok ? .4 : .07); setTimeout(() => bus.disconnect(), 1800); fin(!!ok); };
      return { pos: () => Math.min(s.len, toBeat(Math.max(0, c.currentTime - t0))), stop: () => stop(false), done, sec: toSec(s.len) };
    },
    length(s) { return Math.round(s.len * 60 / s.bpm + 1.5); },

    async mic() {
      this.init(); this.want = true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
      await this._open(); return true;
    },
    async _open() {
      if (this.stream) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
      // телефон любить «чистити» звук від усього, що не голос, — просимо цього не робити
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (!this.want) return this._close();
      const c = this.init(); this.src = c.createMediaStreamSource(this.stream);
      if (!this.ear) { this.ear = new PianoEar(c.sampleRate, e => this.onNote && this.onNote(e)); this.ear.tune = this.tune || 0; }
      const feed = b => this.ear.push(b);
      if (!this.tap) {
        try { await c.audioWorklet.addModule('worklet.js'); this.tap = new AudioWorkletNode(c, 'tap', { numberOfOutputs: 0 }); this.tap.port.onmessage = e => feed(e.data); }
        catch (e) { this.tap = c.createScriptProcessor(1024, 1, 1); this.tap.onaudioprocess = e => feed(e.inputBuffer.getChannelData(0).slice()); this.tap.connect(c.destination); }
      }
      if (!this.src) return; this.src.connect(this.tap); this.micOn = true;
      this.stream.getAudioTracks()[0].onended = () => { if (this.stream) { this._close(); this.onLost && this.onLost(); } };
    },
    _close() { this.micOn = false; if (this.src) { try { this.src.disconnect(); } catch (e) {} this.src = null; } if (this.stream) { const s = this.stream; this.stream = null; s.getTracks().forEach(t => t.stop()); } },
    stopMic() { this.want = false; this._close(); },
    // iPhone при ввімкненому мікрофоні грає тихо або з тріском — на час показу мікрофон відпускаємо
    async beforePlay() { if (this.ear) this.ear.enabled = false; if (IOS && this.want && this.stream && !this.keep) { this._close(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} await new Promise(r => setTimeout(r, 120)); } },
    async afterPlay() {
      if (this.want && !this.stream) { const t = performance.now(); try { await this._open(); if (performance.now() - t > 1200) this.keep = true; /* iOS перепитав дозвіл — більше не відпускаємо */ } catch (e) { this.want = false; this.onLost && this.onLost(); } }
      if (this.ear) { this.ear.reset(); this.ear.enabled = true; }
    },
    record() {
      if (!this.stream || !window.MediaRecorder) return null;
      try { const r = new MediaRecorder(this.stream), parts = []; r.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise(ok => r.onstop = () => ok(new Blob(parts, { type: r.mimeType }))); r.start(); return { stop: () => { if (r.state !== 'inactive') r.stop(); return done; } }; } catch (e) { return null; }
    }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.ctx && S.ctx.state !== 'running') S.ctx.resume().catch(() => {}); });
  root.Sound = S;
})(window);
