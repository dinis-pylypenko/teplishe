/* Тепліше: хід уроку. Механіка — «холодно, тепліше, гаряче», а тепло клавіш поступово згасає. */
{
  'use strict';
  const $ = id => document.getElementById(id), S = Sound, wait = ms => new Promise(r => setTimeout(r, ms));
  const pc = m => ((m % 12) + 12) % 12, isW = m => [0, 2, 4, 5, 7, 9, 11].includes(pc(m));
  const NAMES = ['До', 'До♯', 'Ре', 'Ре♯', 'Мі', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Сі'];
  const wIdx = m => Math.floor(m / 12) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][pc(m)];
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return n + ' ' + (d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c); };

  /* ---------- пам'ять ---------- */
  let mem = { songs: {}, own: [], names: false, tune: 0, kw: 145 };
  try { Object.assign(mem, JSON.parse(localStorage.getItem('teplishe') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('teplishe', JSON.stringify(mem)); } catch (e) {} };
  S.tune = mem.tune;
  const allSongs = () => [...SONGS, ...mem.own.map(o => songFromHeard(o.id, o.title, o.ev))];

  /* ---------- клавіатура ---------- */
  const K = {
    map: {}, segs: [], ruler: false,
    build(segs, fingers) {
      this.segs = segs; this.fingers = fingers || {}; const box = $('keys'), W = box.clientWidth || innerWidth; box.textContent = ''; this.map = {};
      const list = segs.map(([a, b]) => { const r = []; for (let m = a; m <= b; m++) if (isW(m)) r.push(m); return r; });
      const n = list.reduce((s, r) => s + r.length, 0), gap = segs.length > 1 ? 18 : 0;
      let ww = (W - gap * (segs.length - 1)) / n, x = 0;
      if (this.ruler && segs.length === 1) { ww = mem.kw; x = (W - ww * n) / 2; }
      list.forEach((r, si) => {
        if (segs.length > 1) { const h = document.createElement('div'); h.className = 'hand'; h.textContent = si ? 'права' : 'ліва'; h.style.left = x + 6 + 'px'; box.append(h); }
        for (const m of r) {
          this.key(box, m, x, ww, 'w');
          const s = m + 1; if (!isW(s) && s <= segs[si][1] + 1 && (m !== r[r.length - 1])) this.key(box, s, x + ww * (1 - 0.3), ww * 0.6, 'b');
          x += ww;
        }
        if (si < list.length - 1) { const g = document.createElement('div'); g.className = 'gap'; g.style.cssText = `left:${x}px;width:${gap}px`; box.append(g); x += gap; }
      });
      this.ww = ww; this.whites = list.flat(); this.clear();
    },
    key(box, m, x, w, cls) {
      const d = document.createElement('div'); d.className = 'k ' + cls; d.style.left = x + 'px'; d.style.width = w + 'px'; d.dataset.m = m;
      d.addEventListener('pointerdown', e => { e.preventDefault(); tap(m); });
      if (mem.names) { const s = document.createElement('span'); s.className = 'nm'; s.textContent = NAMES[pc(m)]; if (w > 30) d.append(s); }
      box.append(d); this.map[m] = { el: d, x: x + w / 2 };
    },
    near(m, to) { let b = m; const t = to ?? (this.segs[0][0] + this.segs[this.segs.length - 1][1]) / 2; while (b - t > 6) b -= 12; while (t - b > 6) b += 12; return b; },
    clear() { for (const m in this.map) { const e = this.map[m].el; delete e.dataset.h; e.classList.remove('mark'); const f = e.querySelector('.fin'); if (f) f.remove(); } },
    hot(ms, h = 5, finger = true) {
      this.clear(); for (const m of ms) { const k = this.map[m]; if (!k) continue; k.el.dataset.h = h; const f = this.fingers[m]; if (finger && f) { const s = document.createElement('span'); s.className = 'fin'; s.textContent = f; k.el.prepend(s); } }
    },
    thermal(target) { // теплова карта: що ближче до потрібної клавіші, то гарячіше
      for (const m in this.map) { const d = Math.abs(wIdx(+m) - wIdx(target)); if (+m === target) { this.map[m].el.dataset.h = 5; continue; } this.map[m].el.dataset.h = Math.max(0, 4 - Math.max(1, d)); }
    },
    press(m, cls) { const k = this.map[m]; if (!k) return; k.el.classList.add('dn', cls); setTimeout(() => k.el.classList.remove('dn', cls), 260); },
  };

  /* ---------- кіт ---------- */
  const spr = {}; for (const n of ['sit', 'blink', 'happy', 'cold', 'sleep', 'jump']) spr[n] = Cat.toCanvas(n, { cold: n === 'cold' }); spr.bow = Cat.toCanvas('happy', { bow: 1 }); spr.bowsit = Cat.toCanvas('sit', { bow: 1 });
  const C = {
    x: null, mood: 'sit', bow: false,
    show(name, flip) { const c = $('cat').querySelector('canvas'), s = spr[name], k = innerHeight < 480 ? 2 : 4; c.width = s.width; c.height = s.height; c.style.width = s.width * k + 'px'; c.style.height = s.height * k + 'px'; const g = c.getContext('2d'); if (flip) { g.translate(s.width, 0); g.scale(-1, 1); } g.drawImage(s, 0, 0); },
    pose(m) { this.mood = m; this.show(this.bow && m === 'happy' ? 'bow' : this.bow && m === 'sit' ? 'bowsit' : m); },
    to(m, mood, text, tone) {
      const W = $('kb').clientWidth, k = K.map[m]; let x = k ? k.x : m < K.whites[0] ? 24 : W - 24; x = Math.max(30, Math.min(W - 30, x));
      const el = $('cat'), from = this.x; this.x = x; el.style.transform = `translateX(${x - 32}px)`; el.classList.remove('hop', 'cold'); clearTimeout(this.tm);
      if (from !== null && Math.abs(from - x) > 6) { void el.offsetWidth; el.classList.add('hop'); this.show('jump', x < from); this.tm = setTimeout(() => { this.pose(mood); if (mood === 'cold') el.classList.add('cold'); }, 290); }
      else { this.pose(mood); if (mood === 'cold') { void el.offsetWidth; el.classList.add('cold'); } }
      this.say(text, tone);
    },
    say(text, tone) {
      const b = $('bubble'); clearTimeout(this.bt); if (!text) { b.hidden = true; return; }
      b.hidden = false; b.textContent = text; b.dataset.m = tone || ''; const W = $('kb').clientWidth, w = b.offsetWidth, left = Math.max(8, Math.min(W - w - 8, this.x - w / 2)); b.style.left = left - (this.x - 32) + 'px';
      if (tone !== 'keep') this.bt = setTimeout(() => b.hidden = true, 2600);
    },
    idle() { setInterval(() => { if (!$('lesson').hidden && this.mood === 'sit') { this.show(this.bow ? 'bowsit' : 'blink'); setTimeout(() => this.mood === 'sit' && this.pose('sit'), 140); } }, 3400); }
  };

  /* ---------- стежка мелодії: сходинки за висотою, ширина за тривалістю ---------- */
  function drawPath(box, strip, notes, mode) {
    strip.textContent = ''; strip.style.transform = ''; const W = box.clientWidth, H = box.clientHeight, total = notes.reduce((s, e) => s + e.d, 0);
    const all = notes.flatMap(e => e.m), hi = Math.max(...all), lo = Math.min(...all), two = notes.some(e => e.m.length > 1), th = innerHeight < 480 ? 16 : 26;
    const min = Math.min(...notes.map(e => e.d)), u = Math.min(120 / min * Math.min(1, W / 390), Math.max((W - 32) / total, 30 / min)); let x = 16;
    const R = notes.filter(e => e.m.length).map(e => Math.max(...e.m)), rh = [Math.min(...R), Math.max(...R)], top = 10, bot = H - th - 14, split = two ? bot - th - 16 : bot;
    const tiles = notes.map(e => { const t = [...e.m].sort((a, b) => b - a).map((m, i) => {
      const d = document.createElement('div'); d.className = 't' + (i ? ' lh' : ''); const range = i ? 0 : Math.min(split - top, (rh[1] - rh[0]) * 20), mid = i ? 0 : (split - top - range) / 2;
      const y = i ? bot : rh[1] === rh[0] ? split / 2 : top + mid + range * (rh[1] - m) / (rh[1] - rh[0]);
      d.style.cssText = `left:${x}px;width:${Math.max(14, u * (i ? sustain(notes, e) : e.d) - 5)}px;top:${y}px`; d.dataset.y = y; strip.append(d); return d; });
      e.x = x; x += u * e.d; return t; });
    return { tiles, W, len: x, u, H, focus(i) { const over = x + 16 - W; if (over > 0) strip.style.transform = `translateX(${-Math.max(0, Math.min(over, notes[Math.min(i, notes.length - 1)].x - W * 0.3))}px)`; },
      fade() { tiles.flat().forEach(t => t.classList.add('dim')); }, blind() { tiles.flat().forEach(t => { t.classList.add('hid'); if (!t.classList.contains('lh')) t.style.top = split / 2 + 'px'; }); },
      show(i) { tiles[i].forEach(t => { t.style.top = t.dataset.y + 'px'; t.classList.remove('hid', 'dim'); }); } };
  }
  const sustain = (notes, e) => { let i = notes.indexOf(e), d = e.d; while (++i < notes.length && notes[i].m.length < 2) d += notes[i].d; return d; };

  /* ---------- вухо → подія ---------- */
  let onHeard = null, lastEv = 0, cents = 0;
  S.onNote = ev => { lastEv = performance.now(); onHeard && onHeard({ midi: ev.midi, time: ev.time, ev, hits: exp => earJudge(ev, exp, cents), sure: earSure(ev, cents) }); };
  let tapT = 0;
  function tap(m) {
    S.init(); S.note(m, 0, 0.7); lastEv = performance.now(); if (S.ear && S.micOn) { S.ear.enabled = false; clearTimeout(tapT); tapT = setTimeout(() => { S.ear.reset(); S.ear.enabled = !S.busy; }, 900); }
    if (onHeard) onHeard({ midi: m, tap: 1, time: performance.now() / 1000, hits: exp => exp.filter(x => pc(x) === pc(m)), sure: true });
  }
  addEventListener('keydown', e => { if ($('lesson').hidden || e.repeat || e.metaKey || e.ctrlKey) return; const i = 'asdfghjkl;'.indexOf(e.key.toLowerCase()), j = 'фівапролдж'.indexOf(e.key.toLowerCase()), n = i >= 0 ? i : j; if (n >= 0 && K.whites[n]) tap(K.whites[n]); });
  const learnTune = h => { if (!h.ev || h.ev.glide > 30 || !S.ear) return; S.ear.tune = Math.max(-1.6, Math.min(1.6, S.ear.tune + Math.max(-40, Math.min(40, h.ev.cents)) / 100 * 0.15)); mem.tune = S.tune = S.ear.tune; };

  /* ---------- урок ---------- */
  let run = 0;                       // токен: зміна = усе попереднє скасовано
  class Stop extends Error {}
  const alive = id => { if (id !== run) throw new Stop(); };
  let song, stepI, jump = null;
  const talk = (a, b = '') => { $('say').textContent = a; $('sub').textContent = b; };
  const screen = id => { for (const s of ['home', 'lesson', 'done', 'teach']) $(s).hidden = s !== id; id === 'home' ? roomA.start() : roomA.stop(); scrollTo(0, 0); };

  async function demo(id, notes, bpm, p) {
    S.busy = true; try { await S.beforePlay(); alive(id); S.init(); [...new Set(notes.flatMap(e => e.m))].forEach(m => S.buffer(m));
      const q = 60 / bpm; for (let i = 0; i < notes.length; i++) {
        const e = notes[i]; alive(id); if (jump) break; p.focus(i); p.tiles[i][0].classList.add('ok'); K.hot(e.m, 5); const top = Math.max(...e.m);
        e.m.forEach(m => S.note(m, 0, (m === top ? e.d : sustain(notes, e)) * q * 0.95, m === top ? 0.75 : 0.5)); C.to(top, 'happy'); await wait(e.d * q * 1000);
      }
      await wait(250); alive(id); } finally { S.busy = false; if (id === run) { await S.afterPlay(); K.clear(); } }
  }

  /* Прохід: чекаємо кожну ноту скільки треба. Повертає, де була потрібна допомога і коли що зіграно. */
  function pass(id, notes, mode, p, opt = {}) {
    return new Promise((ok, no) => {
      let i = 0, pend = notes[0].m.slice(), helped = false, wrongs = 0, lastD = null, timers = [], tPrev = 0, okPc = -1, okAt = -1; const res = { help: 0, wrong: 0, times: [], slip: [], n: notes.length };
      const stop = () => { timers.forEach(clearTimeout); clearInterval(poll); onHeard = null; window.__teplishe.pass = null; K.clear(); };
      const delay = { hot: [0, 0], fade: [1700, 3000], blind: [4000, 6500], concert: [4500, 7000] }[mode];
      const poll = setInterval(() => {
        if (id !== run) { stop(); no(new Stop()); } else if (jump) { stop(); ok({ ...res, skipped: 1 }); }
        else if (S.micOn && performance.now() - lastEv > 14000 && performance.now() - cueT > 14000) { cueT = lastEv = performance.now(); $('sub').textContent = S.ear.level < 0.004 ? 'Нічого не чую. Постав телефон ближче до піаніно й грай трохи впевненіше.' : 'Шукай гарячу клавішу. Не поспішай, я чекаю.'; }
      }, 120); let cueT = performance.now();
      window.__teplishe.pass = { mode, get i() { return i; }, get pend() { return pend; }, notes }; const need = () => { helped || (res.help++, helped = true); res.slip[i] = 1; };
      const cue = () => {
        timers.forEach(clearTimeout); timers = []; helped = false; wrongs = 0; lastD = null; K.clear(); p.focus(i); p.tiles.forEach((t, j) => t.forEach(x => x.classList.toggle('now', j === i)));
        if (mode === 'hot' || (i === 0 && mode !== 'concert')) K.hot(pend, 5);
        else timers = [setTimeout(() => { K.hot(pend, 3, false); need(); }, delay[0]), setTimeout(() => K.hot(pend, 5), delay[1])];
      };
      const next = () => {
        p.show(i); p.tiles[i].forEach(t => { t.classList.remove('now'); t.classList.add(helped && mode !== 'hot' ? 'help' : 'ok'); });
        if (++i >= notes.length) { stop(); return ok(res); }
        pend = notes[i].m.slice(); cue();
      };
      onHeard = h => {
        const now = performance.now(); let hits = h.hits(pend);
        // пропущену або недочуту ноту не змушуємо повторювати, якщо людина вже грає наступну
        const n1 = notes[i + 1]; if (!hits.length && n1 && (pend.length < notes[i].m.length || (mode === 'concert' && h.sure)) && h.hits([Math.max(...n1.m)]).length) { res.times[i] = res.times[i] ?? h.time; next(); hits = h.hits(pend); }
        if (hits.length) {
          const e = notes[i], top = Math.max(...e.m); if (pend.length === 1 && e.m.length === 1) learnTune(h);
          if (res.times[i] === undefined) res.times[i] = h.time; hits.forEach(m => K.press(m, 'good')); pend = pend.filter(m => !hits.includes(m)); okPc = pc(h.midi); okAt = now;
          if (e.c && opt.pads && !e.done) S.pad(e.c);
          C.to(hits.includes(top) ? top : hits[0], 'happy', wrongs ? 'Гаряче!' : '', 'hot');
          if (!pend.length) next(); else { timers.forEach(clearTimeout); K.hot(pend, 5); $('sub').textContent = pend[0] < top ? 'Додай ліву руку — вона ще гаряча.' : 'І права рука.'; }
          return;
        }
        if (!h.sure || now - okAt < 170 || (pc(h.midi) === okPc && now - okAt < 450)) return;
        const target = Math.max(...pend), m = K.near(h.midi, target), dw = wIdx(target) - wIdx(m), steps = Math.abs(dw), dir = target > m ? 'праворуч' : 'ліворуч';
        wrongs++; res.wrong++; res.slip[i] = 1; need(); K.press(m, 'bad'); if (mode === 'concert') { C.to(m, 'cold'); return; }
        timers.forEach(clearTimeout); K.hot([target], 5); K.thermal(target);
        const cmp = lastD === null ? '' : steps < lastD ? 'Тепліше! ' : steps > lastD ? 'Холодніше. ' : ''; lastD = steps;
        const how = steps === 0 || (!isW(m) && steps < 2) || (!isW(target) && steps < 2) ? 'сусідня ' + dir : 'ще ' + plural(steps, 'біла', 'білі', 'білих') + ' ' + dir;
        C.to(m, 'cold', cmp + how, steps <= 1 ? 'warm' : 'cold');
      };
      if (mode === 'fade') p.fade(); if (mode === 'blind') p.blind(); cue();
    });
  }

  function rhythm(notes, times, slip) { // темп не важливий, важливі лише пропорції
    const r = []; for (let i = 0; i + 1 < notes.length; i++) if (times[i] !== undefined && times[i + 1] !== undefined && !slip[i + 1]) r.push([i, (times[i + 1] - times[i]) / notes[i].d]);
    if (r.length < 3) return null; const s = r.map(x => x[1]).sort((a, b) => a - b), med = s[s.length >> 1]; if (med <= 0) return null;
    const dev = r.map(([i, v]) => ({ i, k: v / med, dev: Math.log2(v / med) })), worst = dev.reduce((a, b) => Math.abs(b.dev) > Math.abs(a.dev) ? b : a);
    return { med, dev, worst };
  }
  async function showRhythm(id, notes, res, p) {
    const r = rhythm(notes, res.times, res.slip); if (!r || Math.abs(r.worst.dev) < 0.6) return true; let x = 16; const y = p.H - 12;
    const l = document.createElement('div'); l.className = 'youl'; l.textContent = 'як звучало в тебе'; l.style.cssText = `left:16px;top:${y - 24}px`; $('strip').append(l);
    for (const d of r.dev) { x = 16 + p.u * notes.slice(0, d.i).reduce((a, n) => a + n.d, 0); const e = document.createElement('div'), w = Math.min(p.u * notes[d.i].d * d.k, p.u * notes[d.i].d * 1.9); e.className = 'you' + (d.i === r.worst.i ? ' bad' : ''); e.style.cssText = `left:${x}px;width:${Math.max(4, w - 4)}px;top:${y}px`; e.style.top = y + (d.i % 2) * 10 - 6 + 'px'; $('strip').append(e); }
    p.tiles[r.worst.i].forEach(t => t.classList.add('now')); p.focus(0);
    const long = notes[r.worst.i].d > Math.min(...notes.map(e => e.d)); talk(r.worst.dev < 0 ? 'Цю клавішу тримай довше' : 'Тут трохи швидше', r.worst.dev < 0 && long ? 'Широка сходинка — довгий звук, вузька — короткий.' : 'Послухай ще раз, як це звучить.');
    await wait(3400); alive(id); return false;
  }

  const PASS = {
    listen: ['Послухай', ''], hot: ['Повтори за гарячими клавішами', 'Грай у своєму темпі, я чекаю на кожен звук.'], fade: ['Ще раз. Тепло згасає', 'Застрягнеш — клавіша знову нагріється.'], blind: ['А тепер з пам’яті', 'Підказок немає, але кіт поруч.']
  };
  function pips(n, i) { $('pips').innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join(''); }

  async function lesson(s, from = 0) {
    const id = ++run; song = s; jump = null; C.bow = false; C.x = null; $('again').textContent = 'Показати ще раз'; $('again').hidden = $('skip').hidden = false; screen('lesson'); $('lesson').classList.remove('concert', 'find'); S.init(); keepAwake(); $('help').hidden = true;
    if (!mem.t0) { mem.t0 = Date.now(); save(); }
    try {
      if (!mem.found) await findHome(id);
      for (stepI = from; stepI < s.steps.length; stepI++) {
        const st = s.steps[stepI]; pips(s.steps.length + 1, stepI); K.build(st.segs || s.segs, s.fingers); C.to(Math.max(...st.notes[0].m), 'sit'); let redo = 0;
        if (stepI === from && s.fingers && !st.two) await place(id, s, st);
        for (let k = 0; k < st.passes.length; k++) {
          const md = st.passes[k]; let p = drawPath($('path'), $('strip'), st.notes); jump = null;
          talk(md === 'listen' ? st.say : PASS[md][0], md === 'listen' ? 'Слухай і дивись, куди стрибає кіт.' : st.rhythm ? st.say + '.' : st.two && md === 'hot' ? st.say + '.' : PASS[md][1]);
          if (md === 'listen') { await wait(700); alive(id); await demo(id, st.notes, s.bpm * (st.two ? 0.8 : 0.85), p); if (jump === 'next') break; continue; }
          const r = await pass(id, st.notes, md, p);
          if (r.skipped) { if (jump === 'again') { jump = null; p = drawPath($('path'), $('strip'), st.notes); talk('Послухай', ''); await demo(id, st.notes, s.bpm * 0.75, p); k--; continue; } if (jump === 'next') continue; }
          await wait(500); alive(id);
          if (md !== 'hot' && !(await showRhythm(id, st.notes, r, p)) && !redo) { redo++; p = drawPath($('path'), $('strip'), st.notes); await demo(id, st.notes, s.bpm * 0.8, p); k--; continue; }
          if (md === 'blind' && r.help > Math.max(1, r.n * 0.3) && !redo) { redo++; talk('Майже. Підігріємо ще раз', ''); await wait(1300); alive(id); k = st.passes.indexOf('fade') - 1; continue; }
          if (k === st.passes.length - 1) { S.ear && S.ear.reset(); talk(r.help ? 'Вийшло! Рухаємось далі' : 'Чисто!', r.help ? '' : 'Жодної підказки.'); C.pose('happy'); await wait(1300); alive(id); }
        }
        const pr = mem.songs[s.id] || (mem.songs[s.id] = {}); pr.step = Math.max(pr.step || 0, stepI + 1); save();
      }
      await concert(s, id);
    } catch (e) { if (!(e instanceof Stop)) { console.error(e); talk('Щось зламалось', 'Вийди й зайди в мелодію ще раз.'); } }
  }

  /* Знайти старт: єдина прикмета на весь застосунок — пара чорних клавіш */
  async function findHome(id) {
    $('lesson').classList.add('find'); K.build([[60, 83]], {}); for (const m of [61, 63, 73, 75]) K.map[m].el.classList.add('mark'); pips(6, 0); $('strip').textContent = ''; C.to(79, 'sleep');
    talk('Знайди дві чорні клавіші поруч', 'Вони перед тобою, ближче до середини. Натисни білу одразу ліворуч від пари.'); $('again').hidden = $('skip').hidden = true;
    let last = null; await new Promise((ok, no) => {
      const poll = setInterval(() => { if (id !== run) { clearInterval(poll); onHeard = null; no(new Stop()); } }, 150), fin = () => { clearInterval(poll); onHeard = null; ok(); }; let dist = null, miss = 0; const heard = [];
      $('help').hidden = !S.micOn; $('help').textContent = 'Я вже на ній, а кіт не там';
      $('help').onclick = () => { if (!last) { $('sub').textContent = 'Поки що нічого не чую. Натисни клавішу й подивись угору праворуч: смужки мають підстрибнути.'; return; } let d = pc(last.midi); if (d > 6) d -= 12; if (Math.abs(d) <= 2 && S.ear) { S.ear.tune += d; mem.tune = S.tune = S.ear.tune; save(); $('sub').textContent = 'Зрозуміло: твоє піаніно налаштоване інакше. Я підлаштувався.'; C.to(72, 'happy', 'Гаряче!', 'hot'); setTimeout(fin, 1400); } else $('sub').textContent = 'Придивись: чорних поруч має бути рівно дві, а не три.'; };
      onHeard = h => {
        if (h.ev && !h.sure && !h.hits([72]).length) return; last = h; if (h.ev && S.ear && h.ev.glide < 30 && heard.length < 4) { heard.push(h.ev.cents); if (heard.length === 1) { S.ear.tune += h.ev.cents / 100 * 0.6; } }
        const m = K.map[h.midi] ? h.midi : K.near(h.midi, 72), to = Math.abs(m - 60) < Math.abs(m - 72) ? 60 : 72;
        if (h.hits([72]).length) { learnTune(h); K.clear(); K.hot([to], 5); K.press(to, 'good'); C.to(to, 'happy', 'Гаряче!', 'hot'); talk('Знайдено! Це твій старт', 'Від цієї клавіші починатимемо завжди.'); return setTimeout(fin, 1900); }
        miss++; const d = Math.abs(wIdx(to) - wIdx(m)), dir = m < to ? 'праворуч' : 'ліворуч'; K.press(m, 'bad'); if (miss > 1) K.thermal(to);
        C.to(m, 'cold', dist !== null && d < dist ? 'Тепліше! Ще ' + dir : dist !== null && d > dist ? 'Холодніше. Іди ' + dir : 'Холодно. Іди ' + dir, d < 2 ? 'warm' : 'cold'); dist = d;
        $('sub').textContent = pc(m) === 5 ? 'Тут чорних три. Шукай місце, де їх лише дві.' : 'Біла клавіша одразу ліворуч від пари чорних. Кіт показує, де ти зараз.';
      };
    }).finally(() => { $('help').hidden = true; $('again').hidden = $('skip').hidden = false; });
    $('lesson').classList.remove('find'); mem.found = 1; save();
  }
  async function place(id, s, st) { // поставити руку
    if (mem.songs[s.id]?.placed) return; const three = s.id === 'shchedryk', seq = (three ? [72, 71, 69] : [60, 62, 64, 65, 67]).map(m => ({ m: [m], d: 1 })), p = drawPath($('path'), $('strip'), seq);
    talk(three ? 'Постав три пальці правої' : 'П’ять пальців правої на п’ять білих', three ? 'Середній на старт, вказівний і великий — на сусідні білі ліворуч. Зіграй по черзі: 3,\u00a02,\u00a01.' : 'Великий на старт, решта поруч. Зіграй по черзі від 1 до 5.');
    const r = await pass(id, seq, 'hot', p); (mem.songs[s.id] || (mem.songs[s.id] = {})).placed = 1; save(); if (!r.skipped) { talk('Рука на місці', 'Тепер вона нікуди не їде.'); await wait(1100); alive(id); } jump = null;
  }

  /* Концерт: супровід іде за людиною, а не людина за ним */
  async function concert(s, id = ++run) {
    song = s; jump = null; screen('lesson'); $('lesson').classList.add('concert'); C.bow = true; C.x = null; pips(s.steps.length + 1, s.steps.length); $('help').hidden = $('skip').hidden = true; $('again').hidden = false; $('again').textContent = 'Послухати цілу';
    try {
      const c = s.concert; K.build(c.segs || s.segs, s.fingers); C.to(Math.max(...c.notes[0].m), 'sit'); const p = drawPath($('path'), $('strip'), c.notes); S.ear && S.ear.reset(); if (!S.busy) await S.afterPlay();
      talk('Сцена твоя', 'Починай, коли готово. Супровід іде за тобою, тож поспішати нікуди.'); const rec = S.micOn ? S.record() : null; const r = await pass(id, c.notes, 'concert', p, { pads: 1 });
      if (r.skipped) { rec && rec.stop(); S.padOff(); if (jump === 'again') { jump = null; const q = drawPath($('path'), $('strip'), c.notes); talk('Послухай цілу мелодію', ''); await demo(id, c.notes, s.bpm, q); return concert(s, id); } return home(); }
      talk('Останній звук…', ''); await wait(1500); S.padOff(2); alive(id); const blob = rec && await rec.stop(); finish(s, r, blob);
    } catch (e) { S.ctx && S.padOff(); if (!(e instanceof Stop)) console.error(e); }
  }

  let url;
  function finish(s, r, blob) {
    ++run; const first = !Object.values(mem.songs).some(x => x.done), pr = mem.songs[s.id] || (mem.songs[s.id] = {}), clean = Math.round(100 * (1 - r.help / r.n)); pr.done = 1; pr.best = Math.max(pr.best || 0, clean); const sec = Math.round((Date.now() - (mem.t0 || Date.now())) / 1000); if (first) mem.firstSec = sec; save();
    screen('done'); $('dtitle').textContent = s.own ? s.title : `«${s.title}» зіграно`; $('dtext').textContent = first ? S.ear ? 'Твоя перша мелодія. На справжньому інструменті, без жодної ноти на папері.' : 'Перша мелодія на екрані. Тепер сідай за справжнє піаніно: пальці вже знають, куди йти.' : clean > 90 ? 'Зіграно з пам’яті. Можна кликати слухачів.' : 'Мелодія є. Зіграй ще раз завтра — і тепло майже не знадобиться.';
    const st = [[clean + '%', 'без підказок']]; if (first && sec > 30 && sec < 3600) st.unshift([Math.floor(sec / 60) + ' хв ' + String(sec % 60).padStart(2, '0') + ' с', 'від першого дотику']); $('dstat').innerHTML = st.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
    if (url) URL.revokeObjectURL(url); $('rec').hidden = !(blob && blob.size > 2000); if (!$('rec').hidden) $('audio').src = url = URL.createObjectURL(blob);
    const list = allSongs(), nx = list.find(x => !mem.songs[x.id]?.done); $('dnext').textContent = nx ? `Далі: «${nx.title}»` : 'До мелодій'; $('dnext').onclick = () => nx ? start(nx) : home(); $('dagain').onclick = () => concert(s);
    const b = $('bow'); b.textContent = ''; const c = document.createElement('canvas'); c.width = 18; c.height = 18; c.getContext('2d').drawImage(spr.bow, 0, 0); c.style.cssText = 'width:144px;height:144px'; b.append(c); roses(); try { S.stopMic(); S.purr(); } catch (e) {}
  }
  function roses() {
    const c = $('roses'), w = c.width = Math.ceil(c.clientWidth / 4), h = c.height = Math.ceil(c.clientHeight / 4), g = c.getContext('2d'), fl = Array.from({ length: 16 }, (_, i) => ({ x: (i * 61 % 100) / 100 * w, y: -6 - i * 9, v: 0.7 + (i % 5) * 0.13, end: h - 5 - (i % 3) * 2 }));
    const paint = () => { g.clearRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { g.fillStyle = '#8f1f33'; g.fillRect(x, 0, 4, h); g.fillStyle = '#b8364a'; g.fillRect(x + 7, 0, 2, h); } g.fillStyle = '#d9a441'; g.fillRect(0, 0, w, 2); g.fillStyle = '#ffe3b0'; g.fillRect(w / 2 - 24, h - 4, 48, 4);
      for (const f of fl) { if (Math.abs(f.x - w / 2) < 20) f.x += f.x < w / 2 ? -22 : 22; const x = f.x | 0, y = f.y | 0; g.fillStyle = '#4f9468'; g.fillRect(x + 1, y + 3, 1, 4); g.fillRect(x + 2, y + 5, 2, 1); g.fillStyle = '#ff8fa0'; g.fillRect(x, y, 3, 3); g.fillStyle = '#fff3dc'; g.fillRect(x + 1, y, 1, 1); } };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fl.forEach(f => f.y = f.end); return paint(); }
    const go = () => { if ($('done').hidden) return; let mv = false; for (const f of fl) if (f.y < f.end) { f.y = Math.min(f.end, f.y + f.v); mv = true; } paint(); mv && requestAnimationFrame(go); }; go();
  }

  /* ---------- вхід і дозвіл на мікрофон ---------- */
  const sheet = html => { $('sheetin').innerHTML = html; const d = $('sheet'); d.open || d.showModal(); return d; };
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });
  async function start(s, go) {
    S.init(); const begin = go || (() => { const pr = mem.songs[s.id]; pr && pr.done ? chooser(s) : lesson(s, pr?.step && pr.step < s.steps.length ? pr.step : 0); });
    if (S.micOn || S.noMic) return begin();
    if (mem.micOk) { try { await S.mic(); return begin(); } catch (e) {} }
    const d = sheet(`<h2>Постав телефон на піаніно</h2><canvas id="stand" style="width:100%;max-width:360px;justify-self:center" width="120" height="58"></canvas><p>На пюпітр, екраном до себе. Застосунок слухатиме клавіші й підказуватиме. Звук нікуди не надсилається, усе відбувається в телефоні.</p><button class="big hot" id="allow">Увімкнути слух</button><button class="quiet" id="nopiano">Піаніно зараз немає, гратиму на екрані</button><div id="micerr" hidden><p></p><button class="quiet" id="copy">Скопіювати посилання</button></div>`);
    stand($('stand'));
    $('allow').onclick = async () => { try { await S.mic(); mem.micOk = 1; save(); d.close(); begin(); } catch (e) { console.warn('mic', e && e.name); $('micerr').hidden = false; $('micerr').firstChild.textContent = e && e.name === 'NotFoundError' ? 'Мікрофона не знайдено. Можна грати на екрані.' : 'Мікрофон не відкрився. Якщо посилання прийшло в Telegram чи Instagram, відкрий його в Safari або Chrome: вбудовані браузери часто не дають мікрофона. Якщо ти вже там — дозволь мікрофон для цієї сторінки й натисни ще раз.'; $('micerr').scrollIntoView({ block: 'end' }); } };
    $('copy').onclick = async e => { const u = location.href.split('#')[0]; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Скопійовано'; } catch (x) { e.target.textContent = u; } };
    $('nopiano').onclick = () => { S.noMic = true; d.close(); begin(); };
  }
  function stand(c) { const g = c.getContext('2d'), R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x, y, w, h); }; R('#7b3b2c', 0, 0, 120, 58); R('#6b3226', 6, 4, 108, 26); R('#8a4634', 34, 30, 52, 3); R('#a35a3e', 0, 33, 120, 2); R('#a3283c', 0, 35, 120, 2); R('#fff3dc', 0, 37, 120, 21); for (let i = 0; i <= 15; i++) R('#bfa98a', i * 8, 37, 1, 21); for (let i = 0; i < 15; i++) if (![2, 6].includes(i % 7)) R('#1b0f18', i * 8 + 6, 37, 5, 12);
    R('#1b1330', 49, 3, 22, 28); R('#ff5b2e', 51, 5, 18, 24); R('#fff3dc', 51, 21, 18, 8); for (let i = 1; i < 5; i++) R('#2a1420', 50 + i * 4, 21, 1, 8); Cat.draw(g, 'sit', 51, 5); R('#ff5b2e', 41, 38, 7, 19); R('#1b0f18', 38, 37, 5, 12); R('#1b0f18', 46, 37, 5, 12); }
  function chooser(s) {
    const d = sheet(`<h2></h2><button class="big hot" id="c1">Зіграти цілою</button><button class="quiet" id="c2">Пройти урок знову</button>${s.own ? '<button class="quiet" id="c3">Видалити мелодію</button>' : ''}`); d.querySelector('h2').textContent = s.title;
    $('c1').onclick = () => { d.close(); concert(s); }; $('c2').onclick = () => { d.close(); lesson(s); };
    if (s.own) $('c3').onclick = e => { if (e.target.dataset.y) { mem.own = mem.own.filter(o => o.id !== s.id); delete mem.songs[s.id]; save(); d.close(); home(); } else { e.target.dataset.y = 1; e.target.textContent = 'Точно видалити? Натисни ще раз'; } };
  }
  S.onLost = () => { if (!$('lesson').hidden) $('sub').textContent = 'Мікрофон вимкнувся. Торкнись смужок угорі праворуч.'; };
  let lock; async function keepAwake() { try { lock = lock && !lock.released ? lock : await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('lesson').hidden) keepAwake(); });

  /* ---------- головна ---------- */
  const roomA = Cat.room($('room'));
  function home() {
    ++run; onHeard = null; S.ctx && S.padOff(0.4); S.stopMic(); lock && lock.release && lock.release().catch(() => {}); screen('home'); const list = allSongs(), nx = list.find(s => !mem.songs[s.id]?.done), any = list.some(s => mem.songs[s.id]?.done);
    $('list').textContent = '';
    list.forEach((s, i) => { const b = document.createElement('button'), pr = mem.songs[s.id]; if (![0, 3].includes(i % 7)) b.className = 'blk'; b.innerHTML = '<span class="title"></span><span class="st"></span><span class="by"></span>'; b.querySelector('.title').textContent = s.title; b.querySelector('.by').textContent = s.by + '. ' + s.what[0].toUpperCase() + s.what.slice(1);
      const st = b.querySelector('.st'); if (pr?.done) st.innerHTML = `<b>${pr.best}%</b>з пам’яті`; else if (pr?.step) st.innerHTML = `<b>${Math.round(100 * pr.step / (s.steps.length + 1))}%</b>уроку`; b.onclick = () => start(s); $('list').append(b); });
    const t = document.createElement('button'); if (![0, 3].includes(list.length % 7)) t.className = 'blk'; t.innerHTML = '<span class="title">Навчи кота своєї</span><span class="st"></span><span class="by">Зіграй її раз, і вона стане уроком</span>'; t.onclick = () => start(null, teach); $('list').append(t);
    $('go').textContent = nx ? (mem.songs[nx.id]?.step ? 'Продовжити' : 'Зіграти') + ` «${nx.title}»` : 'Навчити кота нової'; $('go').onclick = () => nx ? start(nx) : start(null, teach); $('gosub').textContent = nx ? nx.id === 'shchedryk' ? '3 клавіші, до 10 хвилин' : nx.what : 'Усі мелодії вже твої'; if (any) $('lead').textContent = `Мелодій у пальцях: ${list.filter(s => mem.songs[s.id]?.done).length}. Кіт гріє місце для наступної.`;
  }

  /* ---------- своя мелодія ---------- */
  let ev = [];
  function teach() {
    const id = ++run; ev = []; screen('teach'); $('tform').reset(); draw(); if (!S.micOn) { $('tsub').textContent = 'Для цього потрібне піаніно й мікрофон.'; }
    onHeard = h => { if (id !== run || !h.sure || ev.length >= 80) return; let m = h.midi; const p = ev[ev.length - 1]; if (p && h.ev) while (Math.abs(m - p.m) > 9) { const o = m + (m > p.m ? -12 : 12); if ((h.ev.sal[o] || 0) < h.ev.best * 0.7) break; m = o; } if (p && m === p.m && h.time - p.t < 0.12) return; ev.push({ m, t: h.time }); draw(); };
    function draw() { const n = notes(); if (n.length) { const p = drawPath($('tpath'), $('tstrip'), n); p.tiles.flat().forEach(t => t.classList.add('ok')); p.focus(n.length - 1); } else $('tstrip').textContent = ''; $('tplay').disabled = $('tundo').disabled = !n.length; $('tsave').disabled = n.length < 4; $('tsay').textContent = n.length ? plural(n.length, 'звук', 'звуки', 'звуків') + ' у пам’яті' : 'Зіграй мелодію, а я запам’ятаю'; }
    $('tundo').onclick = () => { ev.pop(); draw(); };
    $('tplay').onclick = async () => { const n = notes(), h = onHeard; onHeard = null; S.busy = true; await S.beforePlay(); for (const e of n) { if (id !== run) break; S.note(e.m[0], 0, e.d * 0.95); await wait(e.d * 1000); } S.busy = false; if (id === run) { await S.afterPlay(); onHeard = h; } };
    $('tform').onsubmit = e => { e.preventDefault(); const n = notes(); if (n.length < 4) return; const o = { id: 'own' + Date.now(), title: $('tname').value.trim() || 'Без назви', ev: n.map(x => ({ m: x.m, d: x.d })) }; mem.own.push(o); save(); lesson(songFromHeard(o.id, o.title, o.ev)); };
  }
  const notes = () => ev.map((e, i) => ({ m: [e.m], d: i + 1 < ev.length ? Math.max(0.12, Math.min(2.5, ev[i + 1].t - e.t)) : 1 }));

  /* ---------- налаштування й пояснення ---------- */
  $('openset').onclick = () => {
    const c = Math.round(mem.tune * 100), d = sheet(`<h2>Налаштування</h2><div>
      <label class="opt"><span>Підписи клавіш</span><small>До, Ре, Мі на екранній клавіатурі</small><input type="checkbox" id="o1" ${mem.names ? 'checked' : ''}></label>
      <label class="opt"><span>Клавіші в натуральну величину</span><small>Поклади телефон боком просто над клавішами: гаряча клавіша світиться саме над справжньою. Для мелодій, що вміщаються під долонею. Пробна функція.</small><input type="checkbox" id="o2" ${mem.ruler ? 'checked' : ''}></label></div>
      <p>${Math.abs(c) < 6 ? 'Стрій піаніно: звичайний.' : `Твоє піаніно звучить на ${plural(Math.abs(c), 'цент', 'центи', 'центів')} ${c < 0 ? 'нижче' : 'вище'} за стандарт (100 центів — сусідня клавіша). Застосунок уже підлаштувався.`}</p>
      <button class="quiet" id="o3">Почати все з початку</button><button class="big hot" id="o4">Готово</button>`);
    $('o1').onchange = e => { mem.names = e.target.checked; save(); }; $('o2').onchange = e => { mem.ruler = e.target.checked; save(); }; $('o4').onclick = () => d.close();
    $('o3').onclick = e => { if (e.target.dataset.y) { mem = { songs: {}, own: mem.own, names: false, tune: 0, kw: 145, micOk: mem.micOk }; S.tune = 0; if (S.ear) S.ear.tune = 0; save(); d.close(); home(); } else { e.target.dataset.y = 1; e.target.textContent = 'Поступ зникне. Натисни ще раз'; } };
  };
  $('openhow').onclick = () => {
    const d = sheet(`<h2>Холодно, тепліше, гаряче</h2>
      <div class="how" data-s="cold"><p>Натиснеш не ту клавішу — кіт стрибне на неї, змерзне й покаже, в який бік і на скільки рухатися.</p></div>
      <div class="how" data-s="happy"><p>Потрібна клавіша гаряча. З кожним повтором тепло слабшає, доки мелодія не лишиться в пальцях.</p></div>
      <div class="how" data-s="sit"><p>Телефон чує будь-яке піаніно, навіть давно не настроєне. Звук не покидає телефон.</p></div>
      <div class="how" data-s="bow"><p>Наприкінці — концерт. Супровід іде за тобою: зупинишся — і він почекає.</p></div>
      <p>Усі мелодії належать усім: права на них давно минули. Застосунок безкоштовний, без реклами й реєстрації.</p><button class="big hot" id="h1">Зрозуміло</button>`);
    d.querySelectorAll('.how').forEach(h => { const s = spr[h.dataset.s], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); h.prepend(c); }); $('h1').onclick = () => d.close();
  };

  /* ---------- кнопки уроку, рівень звуку, розмір ---------- */
  $('quit').onclick = $('tquit').onclick = $('dhome').onclick = home; $('again').onclick = () => jump = 'again'; $('skip').onclick = () => jump = 'next';
  $('mic').onclick = async () => { if (S.micOn) return; try { S.noMic = false; await S.mic(); mem.micOk = 1; save(); $('sub').textContent = 'Слухаю.'; } catch (e) { $('sub').textContent = 'Мікрофон закритий у налаштуваннях браузера. Грай на екрані.'; } };
  $('ruler').onclick = e => { const k = +e.target.dataset.k; if (k) { mem.kw = Math.max(90, Math.min(190, mem.kw + k)); save(); K.build(K.segs, K.fingers); } };
  setInterval(() => { for (const id of ['mic', 'tmic']) { const el = $(id); if (!el.offsetParent) continue; el.classList.toggle('off', !S.micOn); el.classList.toggle('live', S.micOn && !S.busy); const lv = S.micOn && S.ear && !S.busy ? Math.min(1, Math.sqrt(S.ear.level * 6)) : 0; [...el.children].forEach((b, i) => b.style.height = S.micOn ? 5 + 19 * Math.max(0, lv - Math.abs(i - 2) * 0.16) + 'px' : ''); } }, 70);
  const fit = () => { K.ruler = !!mem.ruler && innerWidth > innerHeight; if ($('lesson').hidden) return; const keep = {}; for (const m in K.map) if (K.map[m].el.dataset.h) keep[m] = K.map[m].el.dataset.h; K.build(K.segs, K.fingers); for (const m in keep) if (K.map[m]) K.map[m].el.dataset.h = keep[m]; $('ruler').hidden = !(K.ruler && K.segs.length === 1); };
  addEventListener('resize', fit); const kb0 = K.build.bind(K); K.build = (a, b) => { K.ruler = !!mem.ruler && innerWidth > innerHeight; $('ruler').hidden = !(K.ruler && a.length === 1); kb0(a, b); };
  C.idle(); home();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__teplishe = { tap, lesson, concert, finish, get mem() { return mem; }, K, get jump() { return jump; }, set jump(v) { jump = v; }, songs: allSongs, start };
}
