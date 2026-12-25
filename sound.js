/* Звук: синтезований рояль для показу, м'який супровід і мікрофон. Без жодного аудіофайлу. */
(function (root) {
  'use strict';
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const S = {
    ctx: null, out: null, cache: {}, stream: null, src: null, tap: null, ear: null, onNote: null, micOn: false, playing: 0,

    init() {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
        const c = this.ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; c.connect(this.ctx.destination);
        this.out = this.ctx.createGain(); this.out.gain.value = 0.9; this.out.connect(c);
      }
      try { if (IOS && !this.want && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // щоб беззвучний режим не глушив піаніно
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    // струна: обертони з легкою негармонійністю, дві струни в биття, дві швидкості згасання, стук молоточка
    buffer(m) {
      if (this.cache[m]) return this.cache[m];
      const sr = this.ctx.sampleRate, len = sr * 3 | 0, b = this.ctx.createBuffer(1, len, sr), y = b.getChannelData(0), f0 = 440 * Math.pow(2, (m - 69) / 12);
      for (let n = 1; n <= 14; n++) {
        const f = n * f0 * Math.sqrt(1 + 0.00035 * n * n); if (f > sr * 0.42 || f > 9000) break;
        const amp = Math.pow(n, -1.25) * Math.exp(-n * f0 / 5200) * (n % 7 === 0 ? 0.35 : 1) * (0.8 + 0.4 * Math.abs(Math.sin(n * 1.7 + m)));
        const fast = (2.2 + f / 900) / sr, slow = (0.5 + f / 2600) / sr;
        for (const [cents, g] of [[-0.7, 0.55], [0.8, 0.45]]) {
          const w = 2 * Math.PI * f * Math.pow(2, cents / 1200) / sr, k = 2 * Math.cos(w); let s1 = Math.sin(-w), s2 = Math.sin(-2 * w);
          for (let i = 0; i < len; i++) { const s = k * s1 - s2; s2 = s1; s1 = s; y[i] += s * amp * g * (0.7 * Math.exp(-i * fast) + 0.3 * Math.exp(-i * slow)); }
        }
      }
      let lp = 0; for (let i = 0; i < sr * 0.03; i++) { lp += 0.12 * (Math.random() * 2 - 1 - lp); y[i] += lp * 0.5 * Math.exp(-i / (sr * 0.006)); }
      let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(y[i]));
      for (let i = 0; i < len; i++) y[i] *= (0.8 / pk) * Math.min(1, i / (sr * 0.0015)) * Math.min(1, (len - i) / (sr * 0.2));
      return this.cache[m] = b;
    },
    note(m, at = 0, dur = 1, vol = 0.7) {
      this.init(); const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), g = c.createGain();
      s.buffer = this.buffer(m); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.35);
      s.connect(g); g.connect(this.out); s.start(t); s.stop(t + dur + 0.4); return s;
    },
    // супровід вступає плавно, без удару: вухо не сплутає його з клавішею
    pad(ms, dur = 4) {
      this.init(); const c = this.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter();
      this.padOff(1.4); f.type = 'lowpass'; f.frequency.value = 1300; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085, t + 0.6);
      const os = []; for (const m of ms) for (const d of [-5, 4]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = d; o.connect(f); o.start(t); os.push(o); }
      f.connect(g); g.connect(this.out); this._pad = { g, os };
    },
    padOff(rel = 1.5) {
      const p = this._pad; if (!p) return; this._pad = null; const t = this.ctx.currentTime;
      p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(Math.max(0.0001, p.g.gain.value), t); p.g.gain.linearRampToValueAtTime(0.0001, t + rel); p.os.forEach(o => o.stop(t + rel + 0.1));
    },
    purr() { // задоволене муркотіння
      this.init(); const c = this.ctx, t = c.currentTime, o = c.createOscillator(), a = c.createOscillator(), ag = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 52; f.type = 'lowpass'; f.frequency.value = 420; a.frequency.value = 23; ag.gain.value = 0.05; g.gain.value = 0;
      a.connect(ag); ag.connect(g.gain); o.connect(f); f.connect(g); g.connect(this.out); o.start(t); a.start(t); o.stop(t + 1.6); a.stop(t + 1.6);
    },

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
      this.src.connect(this.tap); this.micOn = true;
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
