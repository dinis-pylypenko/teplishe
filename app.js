/* Тепліше: хід уроку.
   Дві ідеї. 1) «Холодно, тепліше, гаряче»: кіт показує, де ти насправді й куди рухатися. 2) Тепло переходить із клавіш у місто:
   підказки на клавішах слабшають, а у вікнах пісні світла дедалі більше. */
{
  'use strict';
  const $ = id => document.getElementById(id), S = Sound, wait = ms => new Promise(r => setTimeout(r, ms));
  const pc = m => ((m % 12) + 12) % 12, isW = m => [0, 2, 4, 5, 7, 9, 11].includes(pc(m));
  const NAMES = ['До', 'До♯', 'Ре', 'Ре♯', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Сі'];
  const wIdx = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][pc(m)];
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); };
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  /* ---------- пам'ять ---------- */
  let mem = { v: 2, songs: {}, own: [], names: false, tune: 0, kw: 145 }, first = null;
  try { const o = JSON.parse(localStorage.getItem('teplishe') || 'null'); if (o) { if (o.v === 2) Object.assign(mem, o); else first = o; } } catch (e) {}
  const save = () => { try { localStorage.setItem('teplishe', JSON.stringify(mem)); } catch (e) {} };
  let ownCache = {};
  const allSongs = () => [...SONGS, ...mem.own.map(o => ownCache[o.id] || (ownCache[o.id] = songFromHeard(o)))];
  const rec = s => mem.songs[s.id] || (mem.songs[s.id] = { l: {} });
  const raw = s => { const r = rec(s), f = (x, n) => Array.from({ length: n }, (_, i) => +(x || '')[i] || 0); return { R: f(r.R, s.R.length), L: f(r.L, s.L.length) }; };
  // місто потроху вихолоняє: що давніше грали, то більше вікон чекають (вивчене не зникає ніколи)
  function lit(s) { const a = raw(s), r = rec(s), d = r.at ? (Date.now() - r.at) / 864e5 : 0, out = d < 2 ? 0 : d < 4 ? .12 : d < 8 ? .25 : d < 15 ? .4 : .55; if (out) for (const h of ['R', 'L']) a[h] = a[h].map((v, i) => v === 2 && hash(i * 7 + h.length + s.len) < out ? 1 : v); return a; }
  const store = (s, a) => { const r = rec(s); r.R = a.R.join(''); r.L = a.L.join(''); r.at = Date.now(); save(); };
  const pct = (s, a = lit(s)) => Math.round(100 * [...a.R, ...a.L].reduce((x, v) => x + v, 0) / 2 / (s.R.length + s.L.length));
  /* Щойно вивчене шукаємо по всій пісні: чотири удари мотиву «Щедрика» звучать у ній двадцять разів */
  function learned(s, ev, lv = 1, at) {
    const a = lit(s), fresh = []; for (const [h, k] of [['R', 'r'], ['L', 'l']]) { const q = ev.filter(e => e[k]).map(e => ({ m: e[k].m, t: e.t })), A = s[h]; if (!q.length) continue;
      if (q.length < 2) { const i = A.findIndex(n => at !== undefined && n.m === q[0].m && Math.abs(n.t - at - q[0].t) < .02); if (i >= 0 && a[h][i] < lv) { a[h][i] = lv; fresh.push([h, i]); } continue; } // один звук — лише на своєму місці
      for (let i = 0; i + q.length <= A.length; i++) if (q.every((x, j) => A[i + j].m === x.m && Math.abs(A[i + j].t - A[i].t - (x.t - q[0].t)) < .02)) for (let j = 0; j < q.length; j++) if (a[h][i + j] < lv) { a[h][i + j] = lv; fresh.push([h, i + j]); } }
    store(s, a); return fresh;
  }
  if (first) { // перехід із першої версії: нічого з вивченого не губимо
    for (const k of ['names', 'tune', 'kw', 'found', 't0', 'micOk', 'firstSec', 'ruler']) if (first[k] !== undefined) mem[k] = first[k];
    mem.own = (first.own || []).map(o => ({ id: o.id, title: o.title, n: o.n || (o.ev || []).map(e => [e.m[0], e.d]) })).filter(o => o.n.length > 3);
    for (const s of allSongs()) { const o = (first.songs || {})[s.id]; if (!o) continue; const r = rec(s), got = s.own ? (o.done ? ['a'] : []) : o.done ? s.v1 : s.v1.slice(0, s.id === 'shchedryk' ? (o.step >= 4 ? 2 : o.step ? 1 : 0) : Math.floor((o.step || 0) / 3)); r.placed = o.placed; if (o.done) r.heard = 1; for (const l of s.lessons) if (got.includes(l.id)) { r.l[l.id] = 1; l.steps.forEach(st => learned(s, st.ev, o.done ? 2 : 1, st.at)); } }
    save();
  }
  S.tune = mem.tune;

  /* ---------- клавіатура ---------- */
  const K = {
    map: {}, segs: [], ruler: false,
    build(segs) {
      this.segs = segs; this.ruler = !!mem.ruler && innerWidth > innerHeight; $('ruler').hidden = !(this.ruler && segs.length === 1); const box = $('keys'), W = box.clientWidth || innerWidth; box.textContent = ''; this.map = {};
      const list = segs.map(([a, b]) => { const r = []; for (let m = a; m <= b; m++) if (isW(m)) r.push(m); return r; });
      const n = list.reduce((s, r) => s + r.length, 0), gap = segs.length > 1 ? 16 : 0;
      let ww = (W - gap * (segs.length - 1)) / n, x = 0;
      if (this.ruler && segs.length === 1) { ww = mem.kw; x = (W - ww * n) / 2; }
      box.classList.toggle('tight', ww < 42);
      list.forEach((r, si) => {
        if (segs.length > 1) { const h = document.createElement('div'); h.className = 'hand'; h.textContent = si ? 'права' : 'ліва'; h.style.left = x + 5 + 'px'; box.append(h); }
        for (const m of r) { this.key(box, m, x, ww, 'w'); const s = m + 1; if (!isW(s) && m !== r[r.length - 1]) this.key(box, s, x + ww * .7, ww * .6, 'b'); x += ww; }
        if (si < list.length - 1) { const g = document.createElement('div'); g.className = 'gap'; g.style.cssText = `left:${x}px;width:${gap}px`; box.append(g); x += gap; }
      });
      this.ww = ww; this.whites = list.flat(); this.clear();
    },
    key(box, m, x, w, cls) {
      const d = document.createElement('div'); d.className = 'k ' + cls; d.style.left = x + 'px'; d.style.width = w + 'px';
      d.addEventListener('pointerdown', e => { e.preventDefault(); tap(m); });
      if (mem.names && w > 30) { const s = document.createElement('span'); s.className = 'nm'; s.textContent = NAMES[pc(m)]; d.append(s); }
      box.append(d); this.map[m] = { el: d, x: x + w / 2 };
    },
    near(m, to) { let b = m; while (b - to > 6) b -= 12; while (to - b > 6) b += 12; return b; },
    clear() { for (const m in this.map) { const e = this.map[m].el; delete e.dataset.h; e.classList.remove('mark'); const f = e.querySelector('.fin'); if (f) f.remove(); } },
    hot(ns, h = 5, finger = true) { this.clear(); for (const n of ns) { const k = this.map[n.m]; if (!k) continue; k.el.dataset.h = h; if (finger && n.f) { const s = document.createElement('span'); s.className = 'fin'; s.textContent = n.f; k.el.prepend(s); } } },
    thermal(target) { // теплова карта: що ближче до потрібної клавіші, то гарячіше
      for (const m in this.map) { const d = Math.abs(wIdx(+m) - wIdx(target)); if (+m === target) { this.map[m].el.dataset.h = 5; continue; } this.map[m].el.dataset.h = isW(+m) ? Math.max(0, 4 - Math.max(1, d)) : 1; }
    },
    press(m, cls) { const k = this.map[m]; if (!k) return; k.el.classList.add('dn', cls); setTimeout(() => k.el.classList.remove('dn', cls), 260); }
  };
  const auto = (ms, n = 5) => { let a = Math.min(...ms), b = Math.max(...ms); if (!isW(a)) a--; if (!isW(b)) b++; const cnt = () => wIdx(b) - wIdx(a) + 1; for (let r = 1; cnt() < n; r ^= 1) { if (r) { b++; if (!isW(b)) b++; } else { a--; if (!isW(a)) a--; } } return [a, b]; };
  const covers = (v, ms) => v && ms.every(m => m >= v[0] && m <= v[1]);
  function viewOf(ev, p = {}) { const r = ev.filter(e => e.r).map(e => e.r.m), l = ev.filter(e => e.l).map(e => e.l.m), o = []; if (l.length) o.push(covers(p.vL, l) ? p.vL : auto(l)); if (r.length) o.push(covers(p.vR, r) ? p.vR : auto(r)); return o; }

  /* ---------- кіт ---------- */
  const spr = {}; for (const n of ['sit', 'blink', 'happy', 'cold', 'sleep', 'jump']) spr[n] = Cat.toCanvas(n, { cold: n === 'cold' }); spr.bow = Cat.toCanvas('happy', { bow: 1 }); spr.bowsit = Cat.toCanvas('sit', { bow: 1 });
  const C = {
    x: null, mood: 'sit', bow: false,
    show(name, flip) { const c = $('cat').querySelector('canvas'), s = spr[name], k = innerHeight < 480 ? 3 : 4; c.width = s.width; c.height = s.height; c.style.width = s.width * k + 'px'; c.style.height = s.height * k + 'px'; const g = c.getContext('2d'); if (flip) { g.translate(s.width, 0); g.scale(-1, 1); } g.drawImage(s, 0, 0); },
    pose(m) { this.mood = m; this.show(this.bow && m === 'happy' ? 'bow' : this.bow && m === 'sit' ? 'bowsit' : m); },
    to(m, mood, text, tone) {
      const W = $('kb').clientWidth, k = K.map[m]; let x = k ? k.x : m < K.whites[0] ? 24 : W - 24; x = Math.max(34, Math.min(W - 38, x));
      const el = $('cat'), from = this.x; this.x = x; el.style.transform = `translateX(${x - 32}px)`; el.classList.remove('hop', 'cold'); clearTimeout(this.tm);
      if (from !== null && Math.abs(from - x) > 6) { void el.offsetWidth; el.classList.add('hop'); this.show('jump', x < from); this.tm = setTimeout(() => { this.pose(mood); if (mood === 'cold') el.classList.add('cold'); }, 290); }
      else { this.pose(mood); if (mood === 'cold') { void el.offsetWidth; el.classList.add('cold'); } }
      this.say(text, tone);
    },
    say(text, tone) {
      const b = $('bubble'); clearTimeout(this.bt); if (!text) { b.hidden = true; return; }
      b.hidden = false; b.textContent = text; b.dataset.m = tone || ''; const W = $('kb').clientWidth, w = b.offsetWidth, left = Math.max(8, Math.min(W - w - 8, this.x - w / 2)); b.style.left = left - (this.x - 32) + 'px';
      this.bt = setTimeout(() => b.hidden = true, 2600);
    },
    idle() { setInterval(() => { if (!$('lesson').hidden && this.mood === 'sit') { this.show(this.bow ? 'bowsit' : 'blink'); setTimeout(() => this.mood === 'sit' && this.pose('sit'), 140); } }, 3400); }
  };

  /* ---------- екрани ---------- */
  const towns = { song: new Town($('town')), lesson: new Town($('street')), done: new Town($('pano')), teach: new Town($('tstreet')) };
  const screen = id => { for (const s of ['home', 'song', 'lesson', 'done', 'teach']) $(s).hidden = s !== id; id === 'home' ? roomA.start() : roomA.stop(); for (const k in towns) k === id ? 0 : towns[k].stop(); scrollTo(0, 0); };
  function theme(id, s) { const T = SKIES[s.sky] || SKIES.own, e = $(id).style, d = skyShade(T.near, -.36); e.setProperty('--deep', d); e.setProperty('--line', skyShade(d, .13)); e.setProperty('--btn', skyShade(d, .17)); e.setProperty('--night', T.sky[0]); document.querySelector('meta[name=theme-color]').content = T.sky[0]; }
  const talk = (a, b = '') => { $('say').textContent = a; $('sub').textContent = b; };
  const headOf = (scene, el) => el.getBoundingClientRect().bottom - scene.getBoundingClientRect().top + 6;
  // сцена з подій уроку: будинки правої та лівої руки
  function street(s, ev, o = {}) {
    const R = [], L = [], len = ev.len ?? ev.reduce((a, e) => a + e.d, 0); for (const e of ev) for (const [k, A] of [['r', R], ['l', L]]) if (e[k]) { e[k] = { ...e[k], i: A.length }; A.push({ ...e[k], t: e.t, d: Math.max(.25, Math.min(e[k].d, len - e.t)) }); }
    towns.lesson.stop(); towns.lesson.set({ R, L, len, sky: s.sky, fit: 1, nums: o.nums, fog: o.fog, head: headOf($('lesson'), $('talk')), seed: 3 }); towns.lesson.start(); return towns.lesson;
  }
  const whole = (T, s, l, extra = {}) => { T.stop(); T.set({ R: s.R, L: s.L, len: s.len, sky: s.sky, lit: l, tower: s.R.length > 20 ? Math.max(...s.R.map(n => n.m)) : -1, ...extra }); T.start(); return T; };

  /* ---------- вухо → подія ---------- */
  let onHeard = null, lastEv = 0;
  S.onNote = ev => { lastEv = performance.now(); onHeard && onHeard({ midi: ev.midi, time: ev.time, ev, hits: exp => earJudge(ev, exp, 0), sure: earSure(ev, 0), firm: earFirm(ev) }); };
  let tapT = 0;
  function tap(m) {
    S.init(); S.note(m, 0, .8, .72); lastEv = performance.now(); if (S.ear && S.micOn) { S.ear.enabled = false; clearTimeout(tapT); tapT = setTimeout(() => { S.ear.reset(); S.ear.enabled = !S.busy; }, 900); }
    if (onHeard) onHeard({ midi: m, tap: 1, time: performance.now() / 1000, hits: exp => exp.filter(x => pc(x) === pc(m)), sure: true });
  }
  addEventListener('keydown', e => { if ($('lesson').hidden || e.repeat || e.metaKey || e.ctrlKey) return; const i = 'asdfghjkl;'.indexOf(e.key.toLowerCase()), j = 'фівапролдж'.indexOf(e.key.toLowerCase()), n = i >= 0 ? i : j; if (n >= 0 && K.whites[n]) tap(K.whites[n]); });
  const learnTune = h => { if (!h.ev || h.ev.glide > 30 || !S.ear) return; S.ear.tune = Math.max(-1.6, Math.min(1.6, S.ear.tune + Math.max(-40, Math.min(40, h.ev.cents)) / 100 * 0.15)); mem.tune = S.tune = S.ear.tune; };

  /* ---------- урок ---------- */
  let run = 0;                       // токен: зміна = усе попереднє скасовано
  class Stop extends Error {}
  const alive = id => { if (id !== run) throw new Stop(); };
  let cur, jump = null, perf = null;
  const both = e => [e.r, e.l].filter(Boolean);

  async function demo(id, ev, bpm, T) {
    S.busy = true; try {
      await S.beforePlay(); alive(id); await S.prepare(ev.flatMap(e => e.m)); alive(id); const q = 60 / bpm, t0 = performance.now(); let t = 0;
      for (const e of ev) { alive(id); if (jump) break; K.hot(both(e)); T.aim(e.r ? e.r.i : null, e.l ? e.l.i : null); if (e.r) { S.note(e.r.m, 0, Math.min(3, e.r.d) * q, .74); T.light('R', e.r.i, 2); } if (e.l) { S.note(e.l.m, 0, Math.min(3, e.l.d) * q, .56); T.light('L', e.l.i, 2); } C.to((e.r || e.l).m, 'happy'); t += e.d * q * 1000; await wait(Math.max(0, t0 + t - performance.now())); }
      T.tgt = null; await wait(280); alive(id);
    } finally { S.busy = false; if (id === run) { await S.afterPlay(); K.clear(); } }
  }

  /* Прохід: чекаємо кожну ноту скільки треба. Повертає, де була потрібна допомога і коли що зіграно.
     delay(i) — через скільки проступає підказка: [тепло, гаряче] у мс */
  function pass(id, ev, T, o) {
    return new Promise((ok, no) => {
      let i = 0, pend = ev[0].m.slice(), helped = false, wrongs = 0, lastD = null, timers = [], cueT = performance.now(), sec = null; const res = { help: 0, wrong: 0, times: [], slip: [], miss: [], n: ev.length }, stage = o.mode === 'stage', F = new Follower(ev, stage);
      const stop = () => { timers.forEach(clearTimeout); clearInterval(poll); onHeard = null; window.__teplishe.pass = null; K.clear(); T.tgt = null; };
      const poll = setInterval(() => {
        if (id !== run) { stop(); no(new Stop()); } else if (jump) { stop(); ok({ ...res, skipped: 1 }); }
        else if (S.micOn && performance.now() - lastEv > 14000 && performance.now() - cueT > 14000) { cueT = lastEv = performance.now(); $('sub').textContent = S.ear.level < 0.004 ? 'Нічого не чую. Постав телефон ближче до піаніно й грай трохи впевненіше.' : 'Шукай гарячу клавішу. Не поспішай, я чекаю.'; }
      }, 120);
      const notes = () => both(ev[i]).filter(n => pend.includes(n.m)), aim = () => { const e = ev[i]; T.aim(e.r && pend.includes(e.r.m) ? e.r.i : null, e.l && pend.includes(e.l.m) ? e.l.i : null); };
      window.__teplishe.pass = { mode: o.mode, get i() { return i; }, get pend() { return pend; }, ev }; const need = () => { helped || (res.help++, helped = true); res.slip[i] = 1; };
      const cue = () => {
        timers.forEach(clearTimeout); timers = []; helped = false; wrongs = 0; lastD = null; if (o.section) { const x = o.section(ev[i]); if (x !== sec) { sec = x; o.enter(x); } } K.clear(); aim(); const [a, b] = o.delay(i);
        if (!a) K.hot(notes(), 5); else timers = [setTimeout(() => { K.hot(notes(), 3, false); need(); }, a), setTimeout(() => K.hot(notes(), 5), b)];
      };
      const glow = (k, clean) => { const e = ev[i], n = e[k]; if (!n) return; T.light(k === 'r' ? 'R' : 'L', n.i, clean ? 2 : 1); if (k === 'l' && e.twin !== undefined && stage) T.light('R', e.twin, clean ? 2 : 1); };
      const sync = () => { i = F.i; pend = F.pend; }, next = () => { o.tick && o.tick(ev[i], i, res); };
      onHeard = h => {
        const r = F.feed(h); // що саме зіграно й чи не пропущено чогось дорогою
        for (const k of r.skip) { i = k.i; pend = k.left; const e = ev[i]; if (!k.part && !k.heard) res.slip[i] = 1; if (!k.heard) res.miss[i] = k.left; else for (const h of ['r', 'l']) if (e[h] && k.left.includes(e[h].m)) glow(h, true); res.times[i] = res.times[i] ?? h.time; next(); }
        if (r.hits.length) {
          const jumped = r.skip.length > 0; if (jumped) { i = r.at; helped = false; wrongs = 0; }
          const e = ev[i], top = e.r ? e.r.m : e.l.m; if (e.m.length === 1) learnTune(h);
          if (res.times[i] === undefined) res.times[i] = h.time; r.hits.forEach(m => K.press(m, 'good')); const clean = !helped || !o.delay(i)[0] && !wrongs; for (const k of ['r', 'l']) if (e[k] && r.hits.includes(e[k].m)) glow(k, clean);
          C.to(r.hits.includes(top) ? top : r.hits[0], 'happy', wrongs ? 'Гаряче!' : '', 'hot');
          if (r.full) { next(); sync(); if (F.done) { stop(); return ok(res); } cue(); } else { if (jumped) cue(); sync(); timers.forEach(clearTimeout); K.hot(notes(), 5); aim(); if (!stage) $('sub').textContent = e.l && pend.includes(e.l.m) ? 'Додай ліву руку — вона ще гаряча.' : 'І права рука.'; }
          return;
        }
        if (!r.wrong) return;
        const target = ev[i].r && pend.includes(ev[i].r.m) ? ev[i].r.m : pend[0], m = K.map[h.midi] ? h.midi : K.near(h.midi, target), tg = K.near(target, m), dw = wIdx(tg) - wIdx(m), steps = Math.abs(dw), dir = tg > m ? 'праворуч' : 'ліворуч';
        wrongs++; res.wrong++; need(); K.press(m, 'bad'); if (stage && wrongs < 2) { C.to(m, 'cold'); return; }
        timers.forEach(clearTimeout); K.hot(notes(), 5); if (K.map[target]) K.thermal(target);
        const cmp = lastD === null ? '' : steps < lastD ? 'Тепліше! ' : steps > lastD ? 'Холодніше. ' : ''; lastD = steps;
        const how = steps === 0 || ((!isW(m) || !isW(target)) && steps < 2) ? 'сусідня ' + dir : 'ще ' + plural(steps, 'біла', 'білі', 'білих') + ' ' + dir;
        C.to(m, 'cold', cmp + how, steps <= 1 ? 'warm' : 'cold');
      };
      cue();
    });
  }

  function rhythm(ev, times, slip) { // темп не важливий, важливі лише пропорції
    const r = []; for (let i = 0; i + 1 < ev.length; i++) if (times[i] !== undefined && times[i + 1] !== undefined && !slip[i + 1]) r.push([i, (times[i + 1] - times[i]) / ev[i].d]);
    if (r.length < 3) return null; const s = r.map(x => x[1]).sort((a, b) => a - b), med = s[s.length >> 1]; if (med <= 0) return null;
    return r.map(([i, v]) => ({ i, dev: Math.log2(v / med) })).reduce((a, b) => Math.abs(b.dev) > Math.abs(a.dev) ? b : a);
  }
  async function rhythmTip(id, ev, res, T) {
    const w = rhythm(ev, res.times, res.slip); if (!w || Math.abs(w.dev) < .62) return true; const e = ev[w.i]; T.aim(e.r ? e.r.i : null, e.l ? e.l.i : null);
    if (w.dev < 0) talk('Цей звук довший', 'Широкий будинок — тримай клавішу довше. Послухай ще раз.'); else talk('Тут трохи швидше', 'Вузькі будинки — короткі звуки. Послухай ще раз.');
    await wait(3000); alive(id); return false;
  }

  const DELAY = { hot: [0, 0], fade: [1700, 3000], blind: [4000, 6500] };
  const PASS = { hot: ['Повтори за гарячими клавішами', 'Грай у своєму темпі, я чекаю на кожен звук.'], fade: ['Ще раз. Тепло згасає', 'Застрягнеш — клавіша знову нагріється.'], blind: ['Місто в тумані. Грай з пам’яті', 'Підказок немає, але кіт поруч.'] };
  const pips = (n, i) => { $('pips').hidden = false; $('pmini').hidden = true; $('pips').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join(''); };
  function open(s) { cur = s; jump = null; C.bow = false; C.x = null; theme('lesson', s); $('lesson').classList.remove('find', 'stage'); $('between').hidden = true; for (const b of ['again', 'skip']) $(b).hidden = false; $('help').hidden = true; screen('lesson'); S.init(); keepAwake(); if (!mem.t0) { mem.t0 = Date.now(); save(); } }

  async function lesson(s, li) {
    const id = ++run; open(s); try {
      if (!mem.found) await findHome(id, s);
      const L = s.lessons[li], fresh = [], was = pct(s);
      for (let si = 0; si < L.steps.length; si++) {
        const st = L.steps[si], ev = st.ev, newL = st.hand === 'L' && !L.steps.slice(0, si).some(x => x.hand === 'L'); pips(L.steps.length, si); K.build(viewOf(ev, L.p)); C.to((ev[0].r || ev[0].l).m, 'sit'); let redo = 0;
        if (si === 0 && li === 0 && !s.own) await place(id, s, L);
        const passes = st.passes.slice(); for (let k = 0; k < passes.length; k++) {
          const md = passes[k]; jump = null;
          if (md === 'listen') talk(si === 0 ? L.name : newL ? 'Тепер ліва рука' : st.hand === 'B' ? 'Обидві руки разом' : 'Наступний шматочок', si === 0 && !mem.intro ? 'Кожен будинок — один удар. Вищий дах — клавіша правіше, цифра — палець.' : newL ? s.left || 'Це лівий берег: низькі будинки, низькі звуки.' : st.hand === 'B' ? 'Будинки один над одним — натискай разом.' : L.hint + '.');
          else talk(...(st.loop ? ['По колу, без зупинки', 'Три рази поспіль. Тепло згасає.'] : st.join ? ['Склеюємо два шматочки', md === 'blind' ? 'Місто в тумані: грай з пам’яті. Кіт поруч.' : 'Застрягнеш — клавіша знову нагріється.'] : PASS[md]));
          if (md === 'listen') mem.intro = 1;
          const slow = s.slow * (st.hand === 'B' ? .85 : .92), T = street(s, ev, { nums: md === 'listen' || md === 'hot', fog: md === 'blind' });
          if (md === 'listen') { await wait(700); alive(id); await demo(id, ev, slow, T); continue; }
          const r = await pass(id, ev, T, { mode: md, delay: () => DELAY[md] });
          if (r.skipped) { if (jump === 'again') { jump = null; talk('Послухай', ''); await demo(id, ev, slow * .9, street(s, ev, { nums: 1 })); k--; } continue; }
          await wait(450); alive(id);
          if (md !== 'hot' && st.hand !== 'B' && !redo && !(await rhythmTip(id, ev, r, T))) { redo++; await demo(id, ev, slow, street(s, ev, { nums: 1 })); k--; continue; }
          if (md === 'blind' && r.help > Math.max(1, r.n * .3) && redo < 2) { redo = 2; talk('Майже. Підігріємо ще раз', ''); await wait(1300); alive(id); if (!passes.includes('fade')) passes.unshift('fade'); k = passes.indexOf('fade') - 1; continue; }
          if (k === passes.length - 1) { talk(r.help ? 'Вийшло!' : 'Чисто!', r.help ? '' : 'Жодної підказки.'); C.pose('happy'); await wait(1000); alive(id); }
        }
        fresh.push(...learned(s, ev, 1, st.at)); save();
      }
      rec(s).l[L.id] = 1; save(); await between(id, s, li, fresh, was);
    } catch (e) { oops(e); }
  }
  const oops = e => { if (!(e instanceof Stop)) { console.error(e); talk('Щось зламалось', 'Вийди й зайди в пісню ще раз.'); } };
  const anyKey = id => new Promise((ok, no) => { const t = performance.now(), iv = setInterval(() => { if (id !== run) { clearInterval(iv); no(new Stop()); } }, 150), go = () => { clearInterval(iv); onHeard = null; ok(); }; onHeard = h => { if (performance.now() - t > 1400 && h.sure) go(); }; $('bgo').onclick = go; });

  /* Після частини: дивимось, скільки міста вже світиться. Далі — будь-якою клавішею піаніно, телефона торкатися не треба */
  async function between(id, s, li, fresh, was) {
    const D = s.debut, debut = D && D.after === li && !rec(s).debut && s.lessons.slice(0, li + 1).every(l => rec(s).l[l.id]) ? s.secs.filter(x => D.parts.includes(x.p.id)) : null;
    const now = pct(s), next = s.lessons.findIndex((l, i) => i > li && !rec(s).l[l.id]), nx = next >= 0 ? s.lessons[next] : null, a = lit(s), before = { R: a.R.slice(), L: a.L.slice() }; fresh.forEach(([h, i]) => before[h][i] = 0);
    $('again').hidden = $('skip').hidden = true; K.clear(); C.pose('happy'); talk(debut ? 'Час першого виступу' : now > was ? `Світиться ${now}% міста` : 'Частина твоя', debut ? 'Зіграй усе вивчене поспіль.' : s.id === 'shchedryk' && li === 0 && fresh.length > 24 ? `Вивчено чотири удари, а в пісні вони звучать ${plural(Math.round(fresh.length / 4), 'раз', 'рази', 'разів')}.` : '');
    $('sub').textContent += ($('sub').textContent ? ' ' : '') + 'Щоб іти далі, натисни будь-яку клавішу піаніно.'; $('bgo').textContent = debut ? 'На сцену!' : nx ? 'Далі: ' + nx.name : 'Зіграти цілу'; $('between').hidden = false; $('pips').hidden = true; $('pmini').hidden = false; const T = whole(towns.lesson, s, before, { head: headOf($('lesson'), $('talk')) }), map = () => townMini($('pmini'), s, before, -1, 15); map();
    fresh.sort((x, y) => s[x[0]][x[1]].t - s[y[0]][y[1]].t); const from = fresh.length ? s[fresh[0][0]][fresh[0][1]].t : 0; T.follow(T.pad + from * T.u + T.W * .3, 1);
    const go = anyKey(id); let done = false; go.then(() => done = true, () => done = true);
    for (let i = 0; i < fresh.length && !done; i++) { const [h, k] = fresh[i]; before[h][k] = a[h][k]; if (i < 90) { T.light(h, k, 1); T.follow(T.hs[h][k].x); } if (i % 2 === 0 || i === fresh.length - 1) map(); await wait(Math.max(16, Math.min(90, 2600 / fresh.length))); if (id !== run) break; }
    await go; alive(id); S.ear && S.ear.reset(); $('between').hidden = true; await wait(250); alive(id); debut ? play(s, { from: debut[0].t, to: debut[debut.length - 1].t + debut[debut.length - 1].p.len, next }) : nx ? lesson(s, next) : play(s);
  }

  /* Знайти старт: єдина прикмета на весь застосунок — пара чорних клавіш */
  async function findHome(id, s) {
    $('lesson').classList.add('find'); K.build([[60, 83]]); for (const m of [61, 63, 73, 75]) K.map[m].el.classList.add('mark'); pips(6, 0); C.to(79, 'sleep');
    talk('Знайди дві чорні клавіші поруч', 'Вони перед тобою, ближче до середини. Натисни білу одразу ліворуч від пари.'); $('again').hidden = $('skip').hidden = true; towns.lesson.set({ R: [], L: [], len: 1, sky: s.sky, head: 150 }); towns.lesson.start();
    let last = null; await new Promise((ok, no) => {
      const poll = setInterval(() => { if (id !== run) { clearInterval(poll); onHeard = null; no(new Stop()); } }, 150), fin = () => { clearInterval(poll); onHeard = null; ok(); }; let dist = null, miss = 0; const heard = [];
      $('help').hidden = !S.micOn; $('help').textContent = 'Я вже на ній, а кіт не там';
      $('help').onclick = () => { if (!last) { $('sub').textContent = 'Поки що нічого не чую. Натисни клавішу й подивись угору праворуч: смужки мають підстрибнути.'; return; } let d = pc(last.midi); if (d > 6) d -= 12; if (Math.abs(d) <= 2 && S.ear) { S.ear.tune += d; mem.tune = S.tune = S.ear.tune; save(); $('sub').textContent = 'Зрозуміло: твоє піаніно налаштоване інакше. Я підлаштувався.'; C.to(72, 'happy', 'Гаряче!', 'hot'); setTimeout(fin, 1400); } else $('sub').textContent = 'Придивись: чорних поруч має бути рівно дві, а не три.'; };
      onHeard = h => {
        if (h.ev && !h.sure && !h.hits([72]).length) return; last = h; if (h.ev && S.ear && h.ev.glide < 30 && heard.length < 4) { heard.push(h.ev.cents); if (heard.length === 1) S.ear.tune += h.ev.cents / 100 * 0.6; }
        const m = K.map[h.midi] ? h.midi : K.near(h.midi, 72), to = Math.abs(m - 60) < Math.abs(m - 72) ? 60 : 72;
        if (h.hits([72]).length) { learnTune(h); K.clear(); K.hot([{ m: to }], 5); K.press(to, 'good'); C.to(to, 'happy', 'Гаряче!', 'hot'); talk('Знайдено! Це твій старт', 'Від цієї клавіші починатимемо завжди.'); onHeard = null; return setTimeout(fin, 1900); }
        miss++; const d = Math.abs(wIdx(to) - wIdx(m)), dir = m < to ? 'праворуч' : 'ліворуч'; K.press(m, 'bad'); if (miss > 1) K.thermal(to);
        C.to(m, 'cold', dist !== null && d < dist ? 'Тепліше! Ще ' + dir : dist !== null && d > dist ? 'Холодніше. Іди ' + dir : 'Холодно. Іди ' + dir, d < 2 ? 'warm' : 'cold'); dist = d;
        $('sub').textContent = pc(m) === 5 ? 'Тут чорних три. Шукай місце, де їх лише дві.' : 'Біла клавіша одразу ліворуч від пари чорних. Кіт показує, де ти зараз.';
      };
    }).finally(() => { $('help').hidden = true; $('again').hidden = $('skip').hidden = false; });
    $('lesson').classList.remove('find'); mem.found = 1; save();
  }
  async function place(id, s, L) { // поставити руку
    if (rec(s).placed || L.steps[0].hand !== 'R') return; const three = s.id === 'shchedryk', base = { oda: 60, jingle: 72 }[s.id]; if (!three && !base) return;
    const seq = (three ? [[72, 3], [71, 2], [69, 1]] : [0, 2, 4, 5, 7].map((d, i) => [base + d, i + 1])).map(([m, f], i) => ({ r: { m, f, d: 1 }, m: [m], d: 1, t: i })); seq.len = seq.length;
    talk(three ? 'Постав три пальці правої' : 'П’ять пальців правої на п’ять білих', three ? 'Середній на старт, вказівний і великий — на сусідні білі ліворуч. Зіграй по черзі: 3,\u00a02,\u00a01.' : 'Великий на старт, решта поруч. Зіграй по черзі від 1 до 5.');
    const r = await pass(id, seq, street(s, seq, { nums: 1 }), { mode: 'hot', delay: () => DELAY.hot }); rec(s).placed = 1; save(); if (!r.skipped) { talk('Рука на місці', 'Тепер вона нікуди не їде.'); await wait(1100); alive(id); } jump = null;
  }

  /* ---------- ціла пісня ---------- */
  const twoReady = s => s.L.length > 0 && s.lessons.some(l => rec(s).l[l.id] && l.steps.some(x => x.hand !== 'R'));
  const handsOf = s => !s.L.length ? 'R' : rec(s).hands || (s.woven || twoReady(s) ? 'B' : 'R');
  async function play(s, part) {
    const id = ++run; open(s); $('lesson').classList.add('stage'); C.bow = true; const H = part ? (s.woven ? 'B' : 'R') : handsOf(s), all = H === 'B' ? s.ev : s.evR, ev = part ? all.filter(e => e.t >= part.from - 1e-6 && e.t < part.to - 1e-6) : all, sec0 = s.secs.find(x => ev[0].t < x.t + x.p.len - 1e-6), a = lit(s), T = towns.lesson; $('again').hidden = $('skip').hidden = true; $('pips').hidden = true; $('pmini').hidden = false;
    try {
      if (!mem.found) { await findHome(id, s); $('again').hidden = $('skip').hidden = true; $('pips').hidden = true; $('pmini').hidden = false; }
      const shown = { R: a.R.map(v => Math.min(v, 1)), L: a.L.map(v => H === 'B' ? Math.min(v, 1) : 0) }, live = { R: a.R.map(() => 0), L: a.L.map(() => 0) }; talk(part ? 'Перший виступ' : 'Сцена твоя', rec(s).plays && s.pedal !== 0 && !s.own ? 'Порада: притисни праву педаль і міняй її, коли міняється бас. Звук стане широким, як у залі.' : 'Починай, коли готово. Поки граєш, застосунок мовчить: звучить лише твоє піаніно.');
      K.build(viewOf(ev.filter(e => e.t < sec0.t + sec0.p.len - 1e-6), sec0.p)); C.to(both(ev[0])[0].m, 'sit'); whole(T, s, shown, { head: headOf($('lesson'), $('talk')), nums: 'new' }); S.ear && S.ear.reset(); if (S.want && !S.micOn) await S.afterPlay(); alive(id);
      const mark = t => townMini($('pmini'), s, live, t, 15); mark(ev[0].t); const known = i => both(ev[i]).every(n => a[ev[i].l === n ? 'L' : 'R'][n.i] > 0), veteran = rec(s).plays > 0; let begun = false;
      const rc = S.micOn ? S.record() : null, r = await pass(id, ev, T, { mode: 'stage', delay: i => !known(i) ? [0, 0] : veteran ? [3600, 5600] : [2300, 3900],
        section: e => s.secs.find(x => e.t >= x.t - 1e-6 && e.t < x.t + x.p.len - 1e-6), enter: x => { K.build(viewOf(ev.filter(e => e.t >= x.t - 1e-6 && e.t < x.t + x.p.len - 1e-6), x.p)); if (x !== sec0) talk(x.p.name, x.p.cue); },
        tick: (e, i, res) => { if (!begun) { begun = true; if (!s.own) talk(sec0.p.name, sec0.p.cue); } for (const [k, h] of [['r', 'R'], ['l', 'L']]) if (e[k]) live[h][e[k].i] = res.slip[i] || (res.miss[i] || []).includes(e[k].m) ? 1 : 2; mark(ev[i + 1] ? ev[i + 1].t : part ? part.to - .01 : s.len); } });
      if (r.skipped) { rc && rc.stop(); return; }
      talk('Останній звук…', ''); await wait(1500); alive(id); const blob = rc && await rc.stop(); finish(s, r, ev, H, blob, part);
    } catch (e) { oops(e); }
  }
  // темні вікна: такти, де знадобилась підказка або була помилка
  function coldSpots(s, r, ev) {
    const pick = s.pick || 0, bars = new Map(); ev.forEach((e, i) => { const w = (r.slip[i] ? 1 : 0); if (!w) return; const b = Math.max(-1, Math.floor((e.t - pick + 1e-6) / s.bar)); bars.set(b, (bars.get(b) || 0) + w); });
    const out = []; for (const b of [...bars.keys()].sort((x, y) => x - y)) { const p = out[out.length - 1]; if (p && b === p.b1 && p.b1 - p.b0 < 2) { p.b1 = b + 1; p.w += bars.get(b); } else out.push({ b0: b, b1: b + 1, w: bars.get(b) }); }
    return out.map(p => ({ from: Math.max(0, pick + p.b0 * s.bar), to: Math.min(s.len, pick + p.b1 * s.bar), w: p.w })).filter(p => p.to > p.from).sort((x, y) => y.w - x.w).slice(0, 4).sort((x, y) => x.from - y.from);
  }
  async function warm(s, spots, H) { // зігріваємо лише холодні місця
    const id = ++run; open(s); try {
      for (let i = 0; i < spots.length; i++) {
        const sp = spots[i], src = H === 'B' ? s.ev : s.evR, a = src.filter(e => e.t >= sp.from - 1e-6 && e.t < sp.to - 1e-6), tail = src.find(e => e.t >= sp.to - 1e-6), ev = [...a, ...(tail ? [tail] : [])].map(e => ({ ...e, t: e.t - sp.from, r: e.r && { ...e.r }, l: e.l && { ...e.l } })), sec = s.secs.find(x => a[0].t >= x.t - 1e-6 && a[0].t < x.t + x.p.len - 1e-6); const idx = a.map(e => ({ r: e.r && e.r.i, l: e.l && e.l.i }));
        const z = ev[ev.length - 1]; z.d = Math.min(z.d, 3); ev.len = z.t + z.d; pips(spots.length, i); K.build(viewOf(ev, sec.p)); C.to(both(ev[0])[0].m, 'sit');
        for (const md of ['listen', 'hot', 'fade']) { jump = null; talk(...(md === 'listen' ? [`Темне вікно ${i + 1} з ${spots.length}`, `Це «${sec.p.name}». Послухай і зігрій.`] : PASS[md])); const T = street(s, ev, { nums: md !== 'fade' }); if (md === 'listen') { await wait(600); alive(id); await demo(id, ev, s.slow * .85, T); continue; } const r = await pass(id, ev, T, { mode: md, delay: () => DELAY[md] }); if (r.skipped) continue; await wait(400); alive(id); }
        const l = lit(s); idx.forEach(x => { if (x.r !== undefined && x.r !== false) l.R[x.r] = Math.max(1, l.R[x.r] || 0); if (x.l !== undefined && x.l !== false) l.L[x.l] = Math.max(1, l.L[x.l] || 0); }); store(s, l); talk('Тепло!', ''); C.pose('happy'); await wait(900); alive(id);
      }
      play(s);
    } catch (e) { oops(e); }
  }

  let url;
  function finish(s, r, ev, H, blob, part) {
    ++run; const isFirst = !Object.values(mem.songs).some(x => x.plays || x.debut), q = rec(s), a = lit(s), clean = Math.round(100 * (1 - r.slip.filter(Boolean).length / r.n));
    ev.forEach((e, i) => { for (const [k, h] of [['r', 'R'], ['l', 'L']]) { const n = e[k]; if (!n) continue; const lost = (r.miss[i] || []).includes(n.m); const v = lost ? Math.min(a[h][n.i], 1) : r.slip[i] ? 1 : 2; a[h][n.i] = v; if (k === 'l' && e.twin !== undefined) a.R[e.twin] = v; } });
    if (clean >= 90 && !part) for (const l of s.lessons) if (H === 'B' || l.steps.every(x => x.hand === 'R')) q.l[l.id] = 1; // хто грає чисто, тому уроки вже не потрібні
    store(s, a); if (part) q.debut = 1; else { q.plays = (q.plays || 0) + 1; q.best = Math.max(q.best || 0, clean); } const sec = Math.round((Date.now() - (mem.t0 || Date.now())) / 1000); if (isFirst) mem.firstSec = sec; save(); const p = pct(s), cold = part ? [] : coldSpots(s, r, ev);
    theme('done', s); screen('done'); $('dtitle').textContent = part ? 'Перший виступ' : s.own ? s.title : `«${s.title}» цілком`; $('dtext').textContent = part ? `«${s.title}» уже впізнають.${S.ear ? ' І звучить це не з телефона, а з твого піаніно.' : ''} Попереду решта міста.` : !cold.length ? H === 'R' && s.L.length ? 'Правий берег світиться весь. Лівий чекає на другу руку.' : 'Жодного темного вікна. Можна кликати слухачів.' : cold.length > 2 ? 'Пісня зіграна від початку до кінця. Де вікна темніші, там пальці вагались.' : 'Майже все місто світиться. Лишилося зовсім трохи.'; if (H === 'R' && s.L.length && !part && cold.length) $('dtext').textContent += ' Лівий берег ще чекає на другу руку.';
    const st = [[p + '%', 'міста світиться'], [clean + '%', 'без підказок']]; if (isFirst && sec >= 60 && sec < 5400) st.push([Math.floor(sec / 60) + ' хв', 'від першого дотику']); $('dstat').innerHTML = st.map(([x, y]) => `<div><b>${x}</b>${y}</div>`).join('');
    if (url) URL.revokeObjectURL(url); const hasRec = !!(blob && blob.size > 2000); $('rec').hidden = !hasRec; if (hasRec) { $('audio').src = url = URL.createObjectURL(blob); const ext = /mp4|m4a|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm', file = new File([blob], `${s.title}.${ext}`, { type: blob.type.split(';')[0] || 'audio/webm' }); $('rsend').textContent = navigator.canShare && navigator.canShare({ files: [file] }) ? 'Надіслати запис' : 'Зберегти запис'; $('rsend').onclick = async () => { try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], title: s.title }); } catch (e) { if (e.name === 'AbortError') return; } const l = document.createElement('a'); l.href = url; l.download = file.name; l.click(); }; }
    const list = allSongs(), nx = list.find(x => x.id !== s.id && !mem.songs[x.id]?.plays), nl = s.lessons.findIndex(l => !q.l[l.id]); $('dnext').textContent = cold.length ? `Зігріти ${plural(cold.length, 'темне місце', 'темні місця', 'темних місць')}` : nl >= 0 ? 'Далі: ' + s.lessons[nl].name : nx ? `Наступне місто: «${nx.title}»` : 'До всіх пісень';
    $('dnext').onclick = () => cold.length ? start(() => warm(s, cold, H)) : nl >= 0 ? start(() => lesson(s, nl)) : nx ? songPage(nx) : home(); $('dagain').onclick = () => start(() => play(s, part)); $('dhome').onclick = () => songPage(s);
    if (part && part.from > 0) setTimeout(() => { x = Math.max(0, part.from * T.u); }, 0);
    townMini($('dmini'), s, a); const T = whole(towns.done, s, a, { head: headOf($('done').querySelector('.scene'), $('done').querySelector('.cap')) }); let x = 0; const my = run; T.catOn(0); const roll = setInterval(() => { if (my !== run || $('done').hidden) return clearInterval(roll); x += 1.1; T.follow(T.W * .36 + x, 1); if (x > T.full - T.W) x = 0; const b = T.hs.R.findIndex(h => h.x > T.cam + T.W * .5); if (b >= 0 && (!T.cb || b !== T.cb)) { T.cb = b; T.catOn(b, .35); } }, 50); if (matchMedia('(prefers-reduced-motion: reduce)').matches) clearInterval(roll);
    S.stopMic();
  }

  /* ---------- сторінка пісні ---------- */
  function stopPerf() { if (perf) { const p = perf; perf = null; p.stop(); } $('song').classList.remove('playing'); $('scue').textContent = ''; }
  function songPage(s) {
    ++run; stopPerf(); onHeard = null; S.stopMic(); cur = s; theme('song', s); screen('song'); $('stitle').textContent = s.title; $('stitle').style.fontSize = s.title.length > 13 ? 'clamp(40px,11.5vw,60px)' : ''; $('sby').textContent = s.by; paintSong(s);
  }
  function paintSong(s) {
    const a = lit(s), p = pct(s, a), r = rec(s), T = whole(towns.song, s, a, { head: headOf($('song').querySelector('.scene'), $('song').querySelector('.cap')) }); $('spct').textContent = p ? p + '%' : ''; townMini($('mini'), s, a); $('tnow').textContent = '0:00'; $('tall').textContent = clock(S.length(s));
    const dark = Math.max(0, s.R.findIndex((n, i) => !a.R[i])), at = p && dark < s.R.length - 1 ? dark : 0; T.follow(T.hs.R[at].x, 1); T.catOn(at);
    const ni = s.lessons.findIndex(l => !r.l[l.id]), nx = s.lessons[ni], hear = () => listen(s), learn = () => start(() => lesson(s, Math.max(0, ni))), whole_ = () => start(() => play(s));
    const B = !r.heard && !p ? [['Послухати цілу', hear], ['Одразу вчити', learn], ['Зіграти з підказками', whole_]] : nx ? [[(p ? 'Далі: ' : 'Вчити: ') + nx.name, learn], ['Послухати цілу', hear], ['Зіграти цілу', whole_]] : [['Зіграти цілу', whole_], ['Послухати цілу', hear], null];
    [$('smain'), $('s2'), $('s3')].forEach((b, i) => { b.hidden = !B[i]; if (B[i]) { b.textContent = B[i][0]; b.onclick = B[i][1]; } });
    $('hands').hidden = !s.L.length || !p && !r.heard; for (const b of $('hands').children) { b.setAttribute('aria-checked', handsOf(s) === b.dataset.h); b.onclick = () => { r.hands = b.dataset.h; save(); for (const x of $('hands').children) x.setAttribute('aria-checked', x === b); }; }
    $('parts').textContent = ''; s.lessons.forEach((l, i) => { const b = document.createElement('button'); b.innerHTML = '<canvas width="9" height="12"></canvas><b></b><small></small><i></i>'; b.querySelector('b').textContent = l.name; b.querySelector('small').textContent = l.hint; b.querySelector('i').textContent = r.l[l.id] ? 'повторити' : i === ni ? 'зараз' : ''; if (i === ni) b.className = 'next'; pane(b.firstChild, r.l[l.id] ? 1 : 0); b.onclick = () => start(() => lesson(s, i)); $('parts').append(b); });
    $('own').hidden = !s.own; $('osend').textContent = 'Надіслати другові'; $('odel').textContent = 'Видалити'; delete $('odel').dataset.y;
  }
  function pane(c, on) { const g = c.getContext('2d'), R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; R(on ? '#fff3dc' : skyShade('#4a3f6a', .1), 0, 0, 9, 12); R(on ? '#ffcf6a' : '#1c1733', 1, 1, 7, 9); R(on ? '#e29a3f' : '#2b2448', 4, 1, 1, 9); R(on ? '#e29a3f' : '#2b2448', 1, 5, 7, 1); R(on ? '#d8c4a4' : '#3a3158', 0, 11, 9, 1); }

  /* Послухати цілу: кіт біжить дахами, вікна запалюються, силует показує, де ми */
  async function listen(s, from = 0) {
    if (perf) { stopPerf(); if (!from) return paintSong(s); } const my = ++run; S.init(); keepAwake(); $('song').classList.add('playing'); $('smain').textContent = 'Готую рояль…'; $('s2').hidden = $('s3').hidden = true;
    const p = perf = await S.perform(s, { from, gone: () => my !== run }); if (!p || my !== run) return; $('smain').textContent = 'Зупинити'; $('smain').onclick = () => { if (p.pos() > s.len * .35) { rec(s).heard = 1; save(); } ++run; stopPerf(); paintSong(s); };
    const T = whole(towns.song, s, null, { head: headOf($('song').querySelector('.scene'), $('song').querySelector('.cap')) }), a = { R: s.R.map(() => 0), L: s.L.map(() => 0) }, pos = [0, 0]; let sec = null, shown = -1;
    const tick = () => {
      if (my !== run || perf !== p) return; const b = p.pos(); [['R', 0], ['L', 1]].forEach(([h, k]) => { const A = s[h]; while (pos[k] < A.length && A[pos[k]].t <= b + .03) { const i = pos[k]++; a[h][i] = 2; if (A[i].t < from - .1) { T.dim(h, i, 2); T.hs[h][i].at = -9e9; } else { T.light(h, i, 2); if (h === 'R') { T.catOn(i, A[i].d * 60 / s.bpm); T.follow(T.hs.R[i].x + 8); } else if (!s.R.length || (s.R[0].t > b && pos[0] === 0)) T.follow(T.hs.L[i].x + 8); } } });
      const x = s.secs.find(q => b >= q.t && b < q.t + q.p.len); if (x && x !== sec && !s.own) { sec = x; $('scue').textContent = x.p.name; } const v = Math.floor(b * 60 / s.bpm); if (v !== shown) { shown = v; $('tnow').textContent = clock(v); } townMini($('mini'), s, a, b); requestAnimationFrame(tick);
    }; tick();
    const ended = await p.done; if (my !== run || !ended) return; perf = null; rec(s).heard = 1; save(); $('song').classList.remove('playing'); $('scue').textContent = 'А тепер твоя черга'; await wait(1500); if (my === run) { paintSong(s); $('scue').textContent = ''; }
  }
  $('scrub').onclick = e => { const r = $('mini').getBoundingClientRect(), x = e.clientX ? (e.clientX - r.left) / r.width : 0, b = Math.max(0, Math.min(.97, x)) * cur.len, i = cur.R.findIndex(n => n.t + n.d > b), t = i > 0 ? cur.R[i].t : 0; if (perf) stopPerf(); listen(cur, t); };
  { let sx = null, c0 = 0; const el = $('town'); el.style.touchAction = 'pan-y'; el.addEventListener('pointerdown', e => { if (!perf) { sx = e.clientX; c0 = towns.song.cam; } }); addEventListener('pointermove', e => { if (sx === null) return; const T = towns.song; if (T.full > T.W) { T.camTo = null; T.cam = Math.max(0, Math.min(T.full - T.W, c0 - (e.clientX - sx) / T.k)); } }); addEventListener('pointerup', () => sx = null); addEventListener('pointercancel', () => sx = null); }

  /* ---------- вхід і дозвіл на мікрофон ---------- */
  const sheet = html => { $('sheetin').innerHTML = html; const d = $('sheet'); d.open || d.showModal(); return d; };
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });
  async function start(begin) {
    stopPerf(); S.init(); if (S.micOn || S.noMic) return begin();
    if (mem.micOk) { try { await S.mic(); return begin(); } catch (e) {} }
    const d = sheet(`<h2>Постав телефон на піаніно</h2><canvas id="stand" style="width:100%;max-width:360px;justify-self:center" width="120" height="58"></canvas><p>На пюпітр, екраном до себе. Застосунок слухатиме клавіші й підказуватиме. Звук нікуди не надсилається, усе відбувається в телефоні.</p><button class="big" id="allow">Увімкнути слух</button><button class="quiet" id="nopiano">Піаніно зараз немає, гратиму на екрані</button><div id="micerr" hidden><p></p><button class="quiet" id="copy">Скопіювати посилання</button></div>`);
    stand($('stand'));
    $('allow').onclick = async () => { try { await S.mic(); mem.micOk = 1; save(); d.close(); begin(); } catch (e) { console.warn('mic', e && e.name); $('micerr').hidden = false; $('micerr').firstChild.textContent = e && e.name === 'NotFoundError' ? 'Мікрофона не знайдено. Можна грати на екрані.' : 'Мікрофон не відкрився. Якщо посилання прийшло в Telegram чи Instagram, відкрий його в Safari або Chrome: вбудовані браузери часто не дають мікрофона. Якщо ти вже там — дозволь мікрофон для цієї сторінки й натисни ще раз.'; $('micerr').scrollIntoView({ block: 'end' }); } };
    $('copy').onclick = async e => { const u = location.href.split('#')[0]; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Скопійовано'; } catch (x) { e.target.textContent = u; } };
    $('nopiano').onclick = () => { S.noMic = true; d.close(); begin(); };
  }
  function stand(c) { const g = c.getContext('2d'), R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; R('#7b3b2c', 0, 0, 120, 58); R('#6b3226', 6, 4, 108, 26); R('#8a4634', 34, 30, 52, 3); R('#a35a3e', 0, 33, 120, 2); R('#a3283c', 0, 35, 120, 2); R('#fff3dc', 0, 37, 120, 21); for (let i = 0; i <= 15; i++) R('#bfa98a', i * 8, 37, 1, 21); for (let i = 0; i < 15; i++) if (![2, 6].includes(i % 7)) R('#1b0f18', i * 8 + 6, 37, 5, 12);
    R('#1b1330', 49, 3, 22, 28); R('#ff5b2e', 51, 5, 18, 24); R('#fff3dc', 51, 21, 18, 8); for (let i = 1; i < 5; i++) R('#2a1420', 50 + i * 4, 21, 1, 8); Cat.draw(g, 'sit', 51, 5); R('#ff5b2e', 41, 38, 7, 19); R('#1b0f18', 38, 37, 5, 12); R('#1b0f18', 46, 37, 5, 12); }
  S.onLost = () => { if (!$('lesson').hidden) $('sub').textContent = 'Мікрофон вимкнувся. Торкнись смужок угорі праворуч.'; };
  let lock; async function keepAwake() { try { lock = lock && !lock.released ? lock : await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('lesson').hidden) keepAwake(); if (document.hidden && perf) { ++run; stopPerf(); if (cur && !$('song').hidden) paintSong(cur); } });

  /* ---------- головна ---------- */
  const roomA = Cat.room($('room'));
  function home() {
    ++run; stopPerf(); onHeard = null; S.stopMic(); lock && lock.release && lock.release().catch(() => {}); screen('home'); document.querySelector('meta[name=theme-color]').content = '#1b1330'; const list = allSongs(), started = list.filter(s => pct(s) > 0), warmed = list.filter(s => rec(s).plays), nx = list.filter(s => !rec(s).plays).sort((a, b) => pct(b) - pct(a))[0];
    $('list').textContent = '';
    for (const s of list) { const b = document.createElement('button'), a = lit(s), p = pct(s, a); b.innerHTML = '<canvas></canvas><span class="tx"><span class="title"></span><span class="st"></span><span class="by"></span></span>'; b.querySelector('.title').textContent = s.title; b.querySelector('.by').textContent = rec(s).at && p && Date.now() - rec(s).at > 2.2 * 864e5 && rec(s).plays ? 'Вихолоняє. Час зігріти' : s.by; b.querySelector('.st').textContent = p ? p + '%' : ''; b.onclick = () => songPage(s); $('list').append(b); still(b.firstChild, s, a); }
    const t = document.createElement('button'); t.innerHTML = '<canvas></canvas><span class="tx"><span class="title">Навчи кота своєї</span><span class="st"></span><span class="by">Зіграй мелодію раз, і вона стане містом</span></span>'; t.onclick = () => start(teach); $('list').append(t); const T = new Town(t.firstChild, { still: 1 }); T.set({ R: [], L: [], len: 1, sky: 'own' });
    $('go').textContent = !started.length ? 'Почати зі «Щедрика»' : nx ? (pct(nx) ? 'Продовжити' : 'Відкрити') + ` «${nx.title}»` : 'Навчити кота нової'; $('go').onclick = () => nx ? songPage(nx) : start(teach); $('gosub').textContent = !started.length ? '3 клавіші, перший результат за 10 хвилин' : warmed.length ? `Пісень зіграно цілком: ${warmed.length}` : 'Місто вже починає світитися';
  }
  function still(cv, s, a) { const T = new Town(cv, { still: 1 }), dark = s.R.findIndex((n, i) => !a.R[i]); T.set({ R: s.R, L: s.L, len: s.len, sky: s.sky, lit: a, head: 72, tower: Math.max(...s.R.map(n => n.m)) }); T.t = 40; const at = pct(s, a) && dark > 0 ? Math.max(0, dark - 4) : 0; T.follow(T.hs.R[at].x, 1); T.draw(); }

  /* ---------- своя мелодія ---------- */
  let heard = [];
  function teach() {
    const id = ++run; heard = []; const sky = { sky: 'own' }; theme('teach', sky); screen('teach'); $('tform').reset(); $('tsub').textContent = S.micOn ? 'Або попроси того, хто вміє. По одній клавіші, без поспіху.' : 'Для цього потрібне піаніно й мікрофон.'; draw();
    onHeard = h => { const p = heard[heard.length - 1], again = p && h.ev && h.ev.weak && h.hits([p.m]).length; if (id !== run || !(h.sure || again || (h.firm && h.ev && h.ev.clarity > .8)) || heard.length >= 80) return; let m = again ? p.m : h.midi; if (p && h.ev && !again) while (Math.abs(m - p.m) > 9) { const o = m + (m > p.m ? -12 : 12); if ((h.ev.sal[o] || 0) < h.ev.best * 0.7) break; m = o; } if (p && m === p.m && h.time - p.t < 0.12) return; heard.push({ m, t: h.time }); draw(); };
    function draw() { const n = notes(), T = towns.teach; T.stop(); let t = 0; const R = n.map(([m, d]) => { const x = { m, d, t }; t += d; return x; }); T.set({ R, L: [], len: Math.max(1, t), sky: 'own', u: 26, head: headOf($('teach').querySelector('.scene'), $('teach').querySelector('.talk')), lit: { R: R.map(() => 2), L: [] } }); if (R.length) { T.follow(T.hs.R[R.length - 1].x, 1); T.catOn(R.length - 1); } T.start(); $('tplay').disabled = $('tundo').disabled = !n.length; $('tsave').disabled = n.length < 4; $('tsay').textContent = n.length ? plural(n.length, 'будинок', 'будинки', 'будинків') + ' збудовано' : 'Зіграй мелодію, а я запам’ятаю'; }
    $('tundo').onclick = () => { heard.pop(); draw(); };
    $('tplay').onclick = async () => { const n = notes(), h = onHeard; onHeard = null; S.busy = true; await S.beforePlay(); await S.prepare(n.map(x => x[0])); for (const [m, d] of n) { if (id !== run) break; S.note(m, 0, d * 0.95, .7); await wait(d * 1000); } S.busy = false; if (id === run) { await S.afterPlay(); onHeard = h; } };
    $('tform').onsubmit = e => { e.preventDefault(); const n = notes(); if (n.length < 4) return; const o = { id: 'own' + Date.now(), title: $('tname').value.trim() || 'Без назви', n }; mem.own.push(o); save(); songPage(allSongs().find(s => s.id === o.id)); };
  }
  const notes = () => heard.map((e, i) => [e.m, i + 1 < heard.length ? +Math.max(0.12, Math.min(2.5, heard[i + 1].t - e.t)).toFixed(2) : 1]);
  // мелодія в самому посиланні: друг відкриє його й отримає урок, сервер не потрібен
  const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([o.title, ...o.n.flatMap(([m, d]) => [m, Math.round(d * 50)])])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  function unpack(x) { try { const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), n = []; if (typeof a[0] !== 'string') return null; for (let i = 1; i + 1 < a.length && n.length < 120; i += 2) { const m = a[i], d = a[i + 1]; if (!Number.isInteger(m) || m < 36 || m > 96 || !(d > 0)) return null; n.push([m, Math.min(3, d / 50)]); } return n.length > 3 ? { title: a[0].slice(0, 40), n } : null; } catch (e) { return null; } }
  $('osend').onclick = async () => { const u = location.href.split('#')[0] + '#m=' + pack(cur.own), text = `Вивчи на піаніно «${cur.title}»`; try { if (navigator.share) return await navigator.share({ title: text, text, url: u }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); $('osend').textContent = 'Посилання скопійовано'; } catch (e) { sheet('<h2>Посилання для друга</h2><p style="overflow-wrap:anywhere;user-select:all"></p>').querySelector('p').textContent = u; } };
  $('odel').onclick = e => { if (e.target.dataset.y) { mem.own = mem.own.filter(o => o.id !== cur.id); delete mem.songs[cur.id]; delete ownCache[cur.id]; save(); home(); } else { e.target.dataset.y = 1; e.target.textContent = 'Точно? Натисни ще раз'; } };

  /* ---------- налаштування й пояснення ---------- */
  $('openset').onclick = () => {
    const c = Math.round(mem.tune * 100), d = sheet(`<h2>Налаштування</h2><div>
      <label class="opt"><span>Підписи клавіш</span><small>До, Ре, Мі на екранній клавіатурі</small><input type="checkbox" id="o1" ${mem.names ? 'checked' : ''}></label>
      <label class="opt"><span>Клавіші в натуральну величину</span><small>Поклади телефон боком просто над клавішами: гаряча клавіша світиться саме над справжньою. Для уроків однією рукою. Пробна функція.</small><input type="checkbox" id="o2" ${mem.ruler ? 'checked' : ''}></label></div>
      <p>${Math.abs(c) < 6 ? 'Стрій піаніно: звичайний.' : `Твоє піаніно звучить на ${plural(Math.abs(c), 'цент', 'центи', 'центів')} ${c < 0 ? 'нижче' : 'вище'} за стандарт (100 центів — сусідня клавіша). Застосунок уже підлаштувався.`}</p>
      <button class="quiet" id="o3">Почати все з початку</button><button class="big" id="o4">Готово</button>`);
    $('o1').onchange = e => { mem.names = e.target.checked; save(); }; $('o2').onchange = e => { mem.ruler = e.target.checked; save(); }; $('o4').onclick = () => d.close();
    $('o3').onclick = e => { if (e.target.dataset.y) { mem = { v: 2, songs: {}, own: mem.own, names: false, tune: 0, kw: 145, micOk: mem.micOk }; S.tune = 0; if (S.ear) S.ear.tune = 0; save(); d.close(); home(); } else { e.target.dataset.y = 1; e.target.textContent = 'Поступ зникне. Натисни ще раз'; } };
  };
  $('openhow').onclick = () => {
    const d = sheet(`<h2>Пісня — це місто</h2>
      <div class="how" data-s="sit"><p>Кожен будинок — одна нота. Вищий дах — вищий звук, ширший будинок — довший. Цифра на табличці — палець: 1 великий, 5 мізинець.</p></div>
      <div class="how" data-s="happy"><p>Права рука — високий правий берег, ліва — низький лівий.</p></div>
      <div class="how" data-s="cold"><p>Не та клавіша? Кіт стрибне на неї, змерзне й покаже, в який бік і на скільки рухатися.</p></div>
      <div class="how" data-s="bow"><p>Тепло переходить із клавіш у вікна: підказки слабшають, а місто світиться. Де пальці вагались, вікна темніші, і їх можна зігріти окремо.</p></div>
      <p>Телефон чує будь-яке піаніно, навіть давно не настроєне. Звук не покидає телефон. Права на всі мелодії давно минули, застосунок безкоштовний, без реклами й реєстрації.</p><button class="big" id="h1">Зрозуміло</button>`);
    d.querySelectorAll('.how').forEach(h => { const s = spr[h.dataset.s], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); h.prepend(c); }); $('h1').onclick = () => d.close();
  };

  /* ---------- кнопки уроку, рівень звуку, розмір ---------- */
  $('quit').onclick = $('bstop').onclick = () => cur ? songPage(cur) : home(); $('tquit').onclick = $('sback').onclick = home; $('again').onclick = () => jump = 'again'; $('skip').onclick = () => jump = 'next';
  $('mic').onclick = async () => { if (S.micOn) return; try { S.noMic = false; await S.mic(); mem.micOk = 1; save(); $('sub').textContent = 'Слухаю.'; } catch (e) { $('sub').textContent = 'Мікрофон закритий у налаштуваннях браузера. Грай на екрані.'; } };
  $('ruler').onclick = e => { const k = +e.target.dataset.k; if (k) { mem.kw = Math.max(90, Math.min(190, mem.kw + k)); save(); keepHeat(); } };
  setInterval(() => { for (const id of ['mic', 'tmic']) { const el = $(id); if (!el.offsetParent) continue; el.classList.toggle('off', !S.micOn); el.classList.toggle('live', S.micOn && !S.busy); const lv = S.micOn && S.ear && !S.busy ? Math.min(1, Math.sqrt(S.ear.level * 6)) : 0; [...el.children].forEach((b, i) => b.style.height = S.micOn ? 5 + 19 * Math.max(0, lv - Math.abs(i - 2) * 0.16) + 'px' : ''); } }, 70);
  const keepHeat = () => { const k = {}; for (const m in K.map) { const e = K.map[m].el; if (e.dataset.h) k[m] = [e.dataset.h, e.querySelector('.fin')?.textContent]; } K.build(K.segs); for (const m in k) if (K.map[m]) { K.map[m].el.dataset.h = k[m][0]; if (k[m][1]) { const s = document.createElement('span'); s.className = 'fin'; s.textContent = k[m][1]; K.map[m].el.prepend(s); } } };
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!$('lesson').hidden) keepHeat(); for (const k in towns) if (!$(k).hidden) towns[k].resize(); if (!$('home').hidden) home(); if (!$('song').hidden && !perf) townMini($('mini'), cur, lit(cur)); }, 160); });
  window.__teplishe = { tap, lesson, play, warm, finish, listen, songPage, home, get mem() { return mem; }, K, get jump() { return jump; }, set jump(v) { jump = v; }, get perf() { return perf; }, songs: allSongs, start, lit, pct, pack, unpack, towns, pass: null };
  C.idle();
  { const m = /^#m=([\w-]{8,4000})$/.exec(location.hash), o = m && unpack(m[1]); if (m) history.replaceState(null, '', location.pathname + location.search); if (o) { const same = mem.own.find(x => JSON.stringify(x.n) === JSON.stringify(o.n)); if (!same) { mem.own.push({ id: 'own' + Date.now(), title: o.title, n: o.n, from: 1 }); save(); } home(); songPage(allSongs().find(s => s.id === (same || mem.own[mem.own.length - 1]).id)); } else home(); }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
