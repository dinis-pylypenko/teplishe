/* Мелодії. Усі — суспільне надбання; ноти звірено з опублікованими партитурами (див. тести/songs-test.js).
   r — права рука, l — ліва: "C5:1" — клавіша:тривалість, "z:3" — мовчить, "=3" — палець, "/" — межа шматочка для вивчення. */
(function (root) {
  'use strict';
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); if (!m) throw new Error('нота? ' + s); return PC[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1); };
  // рядок → [{m, d, t, f, k}], k — номер шматочка
  function line(str, map = {}) {
    let t = 0, k = 0; const out = [];
    for (const w of (str || '').trim().split(/\s+/)) {
      if (!w) continue; if (w === '/') { k++; continue; }
      const [, n, d, f] = /^([A-G]#?\d|z):([\d.]+)(?:=(\d))?$/.exec(w) || (() => { throw new Error('запис? ' + w); })();
      if (n !== 'z') { const m = midi(n); out.push({ m, d: +d, t, f: f ? +f : map[m], k }); }
      t += +d;
    }
    out.len = t; return out;
  }
  const x = (s, n) => Array(n).fill(s).join(' ');

  const M = 'C5:1 B4:.5 C5:.5 A4:1';
  const RH5 = { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 }, LH5 = { 48: 5, 50: 4, 52: 3, 53: 2, 55: 1, 57: 1 };

  const SONGS = [
    { id: 'shchedryk', title: 'Щедрик', by: 'Микола Леонтович, 1916', what: 'Починається з 3 клавіш', bpm: 156, slow: 96, bar: 3, sky: 'winter',
      fr: { 64: 1, 66: 2, 68: 3, 69: 1, 71: 2, 72: 3, 74: 4, 76: 5, 77: 3, 79: 4, 81: 5 }, fl: { 48: 5, 50: 5, 52: 4, 53: 3, 54: 3, 55: 2, 57: 1 },
      parts: [
        { id: 'motif', name: 'Мотив', hint: 'Чотири удари, з яких виростає вся пісня', cue: 'Тихо, ніби здалеку', dyn: .35, vR: [69, 76], r: `${M} / ${x(M, 3)}`, loop: 1 },
        { id: 'down', name: 'Чотири кроки вниз', hint: 'Входить ліва рука', cue: 'Ліва крокує вниз', dyn: .42, vR: [69, 76], vL: [50, 57], r: x(M, 4), l: 'A3:3 G3:3 F3:3 E3:3' },
        { id: 'deep', name: 'Глибше', hint: 'Ліва ходить далі, потім удвічі частіше', cue: 'Ліва йде глибше', dyn: .55, vR: [69, 76], vL: [48, 57], r: `${x(M, 4)} / ${x(M, 4)}`, l: 'F3:3 C3:3 D3:3=4 A3:3 / F3:2 F3:1 A3:2 A3:1 D3:2=4 D3:1=4 A3:2 A3:1' },
        { id: 'high', name: 'Вище', hint: 'Той самий малюнок верхніми пальцями', cue: 'Вище й сміливіше', dyn: .7, vR: [69, 76], vL: [50, 57], r: x('E5:1 D5:.5 E5:.5 C5:1', 4), rk: 'E5:1 D5:.5 E5:.5 C5:1', l: 'E3:2 E3:1 F#3:2 F#3:1 G3:2 G3:1 A3:2 A3:1' },
        { id: 'top', name: 'Кульмінація', hint: 'Один стрибок угору', cue: 'На повну!', dyn: 1, vR: [69, 81], vL: [50, 57], r: 'A5:1 A5:.5 A5:.5 G5:.5 F5:.5 / E5:1 E5:.5 E5:.5 D5:.5 C5:.5 / D5:1 D5:.5 D5:.5 E5:.5 D5:.5 A4:1 A4:.5 A4:.5 A4:1', l: 'A3:2 A3:1 A3:2 A3:1 D3:2 D3:1 A3:2 A3:1' },
        { id: 'run', name: 'Розбіг', hint: 'Сходинками вгору, дві з них чорні', cue: 'Розбігайся вгору', dyn: .8, dry: 1, vR: [64, 76], vL: [50, 57], r: 'E4:.5 F#4:.5 G#4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:1 C5:1 / E4:.5 F#4:.5 G#4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:1 C5:1', rk: 'E4:.5 F#4:.5 G#4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 D5:1 C5:1', l: 'E3:3 E3:3 E3:3 E3:2 F3:1' },
        { id: 'back', name: 'Повернення', hint: 'Знову мотив, а ліва спускається нижче', cue: 'Стихає', dyn: .45, vR: [69, 76], vL: [50, 57], r: x(M, 4), l: 'G3:3 F3:3 E3:3 D3:3' },
        { id: 'end', name: 'Фінал', hint: 'Мотив переходить у ліву руку', cue: 'Тихо. Ластівка відлітає', dyn: .3, vR: [69, 76], vL: [57, 64], r: 'A4:9 / E5:1 D5:.5 E5:.5 A4:3', cut: [3, 14], l: 'C4:1=1 B3:.5=2 C4:.5=1 A3:1=3 / C4:1=1 B3:.5=2 C4:.5=1 A3:1=3 C4:1=1 B3:.5=2 C4:.5=1 A3:1=3 z:2 A3:3=3', lk: 'C4:1=1 B3:.5=2 C4:.5=1 A3:1=3' }
      ], woven: 1, v1: ['motif', 'down'], debut: { after: 1, parts: ['motif', 'down'] }, left: 'Великий палець — на таку саму клавішу, що під великим правої, лише на сім білих лівіше.' },

    { id: 'oda', title: 'Ода до радості', by: 'Людвіг ван Бетховен, 1824', what: '5 клавіш, рука на місці', bpm: 126, slow: 104, bar: 4, pedal: 0, sky: 'sunset', fr: { ...RH5, 55: 1 }, fl: LH5,
      parts: [
        { id: 'a', name: 'Початок', hint: 'П’ять сусідніх клавіш', cue: 'Рівно, як крок', dyn: .55, r: 'E4:1 E4:1 F4:1 G4:1 / G4:1 F4:1 E4:1 D4:1 / C4:1 C4:1 D4:1 E4:1 / E4:1.5 D4:.5 D4:2', l: 'C3:4 G3:4 / C3:4 G3:4' },
        { id: 'a2', name: 'Відповідь', hint: 'Те саме, інший кінець', cue: 'Те саме, але з крапкою', dyn: .65, r: 'E4:1 E4:1 F4:1 G4:1 / G4:1 F4:1 E4:1 D4:1 / C4:1 C4:1 D4:1 E4:1 / D4:1.5 C4:.5 C4:2', l: 'C3:4 G3:4 / C3:4 G3:2 C3:2' },
        { id: 'b', name: 'Середина', hint: 'Дрібніший крок і найнижчий звук', cue: 'М’якше, з питанням', dyn: .5, r: 'D4:1 D4:1 E4:1 C4:1 / D4:1 E4:.5 F4:.5 E4:1 C4:1 / D4:1 E4:.5 F4:.5 E4:1 D4:1 / C4:1 D4:1 G3:1 E4:2 E4:1 F4:1 G4:1', l: 'G3:2 C3:2 G3:2 C3:2 / G3:2 E3:2 A3:1 D3:1 G3:2 / C3:4' },
        { id: 'c', name: 'Останнє слово', hint: 'Усе вже знайоме', cue: 'Урочисто!', dyn: .9, r: 'G4:1 F4:1 E4:1 D4:1 / C4:1 C4:1 D4:1 E4:1 / D4:1.5 C4:.5 C4:2', l: 'G3:4 C3:4 / G3:2 C3:2' }
      ], v1: ['a', 'a2'], debut: { after: 1, parts: ['a', 'a2'] }, left: 'Мізинець лівої — на білу ліворуч від пари чорних, нижче за праву руку.' },

    { id: 'jingle', title: 'Дзвіночки', by: 'Джеймс Пірпонт, 1857', what: 'Приспів на 5 клавішах', bpm: 190, slow: 126, bar: 4, pedal: 0, sky: 'forest', fr: { 67: 1, 69: 2, 71: 2, 72: 1, 74: 2, 76: 3, 77: 4, 79: 5, 81: 5 }, fl: LH5,
      parts: [
        { id: 'v', name: 'Заспів', hint: 'Рука ширша: від Соль до Соль', cue: 'Сани рушають', dyn: .5, r: 'G4:1=1 E5:1=5 D5:1=4 C5:1=3 G4:3=1 G4:.5=1 G4:.5=1 / G4:1=1 E5:1=5 D5:1=4 C5:1=3 A4:4=2 / A4:1=1 F5:1=5 E5:1=4 D5:1=3 B4:4=2 / G5:1 G5:1 F5:1 D5:1 E5:4', l: 'C3:4 C3:4 C3:4 F3:4 / F3:4 G3:4 G3:4 C3:4' },
        { id: 'v2', name: 'Заспів далі', hint: 'Майже те саме, кінець новий', cue: 'Швидше, снігом', dyn: .6, r: 'G4:1=1 E5:1=5 D5:1=4 C5:1=3 G4:4=1 / G4:1=1 E5:1=5 D5:1=4 C5:1=3 A4:3=2 A4:1=1 / A4:1=1 F5:1=5 E5:1=4 D5:1=3 G5:1 G5:1 G5:1.5 G5:.5 / A5:1=5 G5:1=4 F5:1=3 D5:1=2 C5:2=1 G5:2', l: 'C3:4 C3:4 C3:4 F3:4 / F3:4 G3:4 G3:4 C3:2 G3:2' },
        { id: 'c', name: 'Приспів', hint: 'Те, що знають усі', cue: 'Дзвони!', dyn: .85, r: 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 / E5:1 G5:1 C5:1.5 D5:.5 E5:4 / F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 / E5:1 D5:1 D5:1 E5:1 D5:2 G5:2', l: 'C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 / F3:2 F3:2 C3:2 G3:2 D3:2 D3:2 G3:2 G3:2' },
        { id: 'c2', name: 'Приспів і кінець', hint: 'Знайоме, а в кінці — додому', cue: 'І ще раз, гучніше!', dyn: 1, r: 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 / E5:1 G5:1 C5:1.5 D5:.5 E5:4 / F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 / G5:1 G5:1 F5:1 D5:1 C5:4', l: 'C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 / F3:2 F3:2 C3:2 G3:2 G3:2 G3:2 C3:4' }
      ], first: ['c', 'c2', 'v', 'v2'], v1: ['c', 'c2'], debut: { after: 1, parts: ['c', 'c2'] }, left: 'Мізинець лівої — на білу ліворуч від пари чорних, нижче за праву руку.' },

    { id: 'canon', title: 'Канон', by: 'Йоганн Пахельбель, близько 1680', what: 'Повільні кроки', bpm: 104, slow: 92, bar: 4, sky: 'morning', fr: { 62: 1, 64: 2, 65: 3, 67: 1, 69: 2, 71: 3, 72: 3, 74: 4, 76: 5 }, fl: { 48: 5, 52: 4, 53: 3, 55: 2, 57: 1 },
      parts: [
        { id: 'bass', name: 'Вісім кроків', hint: 'Ліва рука: на них тримається все', cue: 'Спокійно, як годинник', dyn: .4, l: 'C3:2 G3:2 A3:2 E3:2 / F3:2 C3:2 F3:2 G3:2' },
        { id: 'a', name: 'Права спускається', hint: 'Крок за кроком униз', cue: 'Права входить згори', dyn: .5, r: 'E5:2 D5:2 C5:2 B4:2=2 / A4:2 G4:2 A4:2 B4:2', l: 'C3:2 G3:2 A3:2 E3:2 / F3:2 C3:2 F3:2 G3:2' },
        { id: 'b', name: 'Ще нижче', hint: 'Той самий спуск на дві клавіші лівіше', cue: 'Тепліше', dyn: .6, r: 'C5:2=5 B4:2=4 A4:2=3 G4:2=2 / F4:2 E4:2 F4:2 D4:2', l: 'C3:2 G3:2 A3:2 E3:2 / F3:2 C3:2 F3:2 G3:2' },
        { id: 'c', name: 'Струмочок', hint: 'Удвічі дрібніше', cue: 'Нехай тече', dyn: .75, r: 'C5:1=1 E5:1=3 G5:1=5 F5:1=4 E5:1=3 C5:1=1 E5:1=3 D5:1=2 / C5:1=2 A4:1=1 C5:1=2 G5:1=5 F5:1=4 A5:1=5 G5:1=4 F5:1=3 E5:4=2', l: 'C3:2 G3:2 A3:2 E3:2 / F3:2 C3:2 F3:2 G3:2 C3:4' }
      ], woven: 1, v1: ['a', 'b'], debut: { after: 1, parts: ['bass', 'a'] }, left: 'Мізинець лівої — на білу ліворуч від пари чорних, ближче до лівого краю.' },

    { id: 'silent', title: 'Тиха ніч', by: 'Франц Грубер, 1818', what: 'Рука трохи мандрує', bpm: 108, slow: 92, bar: 6, sky: 'midnight', fr: { 60: 1, 64: 1, 67: 2, 69: 3 }, fl: LH5,
      parts: [
        { id: 'a', name: 'Початок', hint: 'Гойдання: два рази те саме', cue: 'Тихо, як колиска', dyn: .35, r: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 / D5:2=5 D5:1=5 B4:3=3 C5:2=4 C5:1=4 G4:3=1', l: 'C3:6 C3:6 / G3:6 C3:6' },
        { id: 'b', name: 'Середина', hint: 'Хвиля вгору й назад, двічі', cue: 'Трохи тепліше', dyn: .5, r: 'A4:2 A4:1 C5:1.5=5 B4:.5=4 A4:1 G4:1.5 A4:.5 G4:1 E4:3 / A4:2 A4:1 C5:1.5=5 B4:.5=4 A4:1 G4:1.5 A4:.5 G4:1 E4:3', l: 'F3:6 C3:6 / F3:6 C3:6' },
        { id: 'c', name: 'Вершина й спокій', hint: 'Найвищий звук і довгий спуск', cue: 'Угору, а тоді спокій', dyn: .6, r: 'D5:2=3 D5:1=3 F5:1.5=5 D5:.5=3 B4:1=1 C5:3=2 E5:3=4 / C5:1.5=5 G4:.5=3 E4:1=2 G4:1.5=5 F4:.5=4 D4:1=2 C4:6', l: 'G3:6 C3:6 / C3:3 G3:3 C3:6' }
      ], v1: ['a', 'b', 'c'], debut: { after: 1, parts: ['a', 'b'] }, left: 'Мізинець лівої — на білу ліворуч від пари чорних, нижче за праву руку.' },

    { id: 'grace', title: 'О благодать', by: 'Amazing Grace, 1835', what: '6 білих клавіш', bpm: 86, slow: 84, bar: 3, sky: 'dawn', fr: { 67: 1, 69: 2, 72: 3, 74: 4, 76: 5, 79: 5 }, fl: LH5, pick: 1,
      parts: [
        { id: 'a', name: 'Перший рядок', hint: 'Великий розмах і назад', cue: 'Широко, без поспіху', dyn: .45, r: 'G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 / C5:2 A4:1 G4:2', l: 'z:1 C3:3 C3:3 / F3:3 C3:2' },
        { id: 'b', name: 'Другий рядок', hint: 'Той самий початок, а кінець угорі', cue: 'Підіймається', dyn: .6, r: 'G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 G5:5', l: 'z:1 C3:3 A3:3 G3:5' },
        { id: 'c', name: 'Третій рядок', hint: 'Найвище місце', cue: 'На повний голос', dyn: .85, r: 'E5:1=3 G5:1.5 E5:.5=3 G5:.5 E5:.5=3 C5:2=1 / G4:1 A4:1.5 C5:.5=4 C5:.5=4 A4:.5 G4:2', l: 'z:1 C3:3 C3:3 / F3:3 C3:2' },
        { id: 'd', name: 'Останній рядок', hint: 'Повертаємось додому', cue: 'І стихає', dyn: .5, r: 'G4:1 C5:2 E5:.5 C5:.5 E5:2 D5:1 C5:5', l: 'z:1 A3:3 G3:3 C3:5' }
      ], v1: ['a', 'b', 'd'], debut: { after: 1, parts: ['a', 'b'] }, left: 'Мізинець лівої — на білу ліворуч від пари чорних, нижче за праву руку.' },

    { id: 'elise', title: 'До Елізи', by: 'Людвіг ван Бетховен, 1810', what: 'Перші чорні клавіші', bpm: 250, slow: 150, bar: 6, sky: 'wine', fr: { 60: 1, 64: 1, 68: 2, 69: 4, 71: 5, 72: 5, 74: 4, 75: 4, 76: 5 }, fl: { 48: 5, 52: 4, 55: 2, 57: 1 }, pick: 2,
      parts: (() => {
        const A = 'E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1=2 D5:1 C5:1=3 A4:3=1', B = 'C4:1 E4:1=2 A4:1 B4:3', C = 'E4:1 G#4:1 B4:1=4 C5:3', D = 'E4:1 E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1=2 D5:1 C5:1=3 A4:3=1', L = 'z:8 A3:6 E3:6 A3:6 z:6 A3:6 E3:6';
        return [
          { id: 'a', name: 'Тема', hint: 'Дві клавіші хитаються, а тоді політ униз', cue: 'Легко, пошепки', dyn: .35, r: `${A} / ${B} / ${C} / ${D} / ${B} / E4:1 C5:1=4 B4:1=3 A4:4=2`, l: `${L} A3:4` },
          { id: 'a2', name: 'Тема з містком', hint: 'Кінець веде вгору', cue: 'Ще раз, і вгору', dyn: .42, r: `${A} / ${B} / ${C} / ${D} / ${B} / E4:1 C5:1=4 B4:1=3 A4:3=1 B4:1=2 C5:1=3 D5:1=4`, l: `${L} A3:6` },
          { id: 'b', name: 'Середина', hint: 'Одна форма руки, щоразу на крок нижче', cue: 'Відкрито, співуче', dyn: .65, r: 'E5:3=5 G4:1=1 F5:1=5 E5:1=4 D5:3=3 / F4:1=1 E5:1=5 D5:1=4 C5:3=3 / E4:1=1 D5:1=5 C5:1=4 B4:3=3 / E4:1=1 E5:2=5 E5:3=5 D#5:1 E5:1 D#5:1', l: 'C3:6 G3:6 A3:6 E3:6 z:6' },
          { id: 'c', name: 'Тема востаннє', hint: 'Усе вже знайоме', cue: 'Повертаємось і стихаємо', dyn: .3, r: `E5:1 D#5:1 E5:1 B4:1=2 D5:1 C5:1=3 A4:3=1 / ${B} / ${C} / ${D} / ${B} / E4:1 C5:1=4 B4:1=3 A4:6=2`, l: 'z:6 A3:6 E3:6 A3:6 z:6 A3:6 E3:6 A3:6' }
        ];
      })(), v1: ['a'], debut: { after: 0, parts: ['a'] }, left: 'Великий палець лівої — на білу між другою й третьою з трійки чорних.' }
  ];

  /* ---------- збирання ---------- */
  // дві лінії → спільні події: e.r / e.l — клавіші, що натискаються разом
  function merge(R, L, from = 0, to = 1e9) {
    const at = new Map(), put = (n, h) => { if (n.t < from - 1e-6 || n.t >= to - 1e-6) return; const k = n.t.toFixed(3); if (!at.has(k)) at.set(k, { t: n.t - from }); at.get(k)[h] = n; };
    (R || []).forEach(n => put(n, 'r')); (L || []).forEach(n => put(n, 'l'));
    const ev = [...at.values()].sort((a, b) => a.t - b.t), end = Math.min(to, Math.max(R ? R.len : 0, L ? L.len : 0)) - from;
    ev.forEach((e, i) => { if (e.r && e.l && e.r.m === e.l.m) { e.twin = e.r.i; delete e.r; } e.d = (ev[i + 1] ? ev[i + 1].t : end) - e.t; e.m = [e.r, e.l].filter(Boolean).map(n => n.m); });
    ev.len = end; return ev;
  }
  const sig = L => L.map(n => n.m + ':' + n.d).join(' ');
  const shift = (L, a, b, len) => { const o = L.filter(n => n.t >= a - 1e-6 && n.t < b - 1e-6).map(n => ({ ...n, t: n.t - a })); o.len = len ?? b - a; return o; };
  // межі шматочків у часі
  function chunks(L) { const out = []; for (const n of L) { const c = out[n.k]; if (c) c[1] = n.t + n.d; else out[n.k] = [n.t, n.t + n.d]; } return out.filter(Boolean); }

  function build(s) {
    let t = 0; s.R = []; s.L = []; s.secs = [];
    for (const p of s.parts) {
      p.R = line(p.r, s.fr); p.L = line(p.l, s.fl); p.len = Math.max(p.R.len, p.L.len); p.R.len = p.L.len = p.len; p.t = t;
      p.R.forEach(n => s.R.push({ ...n, t: n.t + t })); p.L.forEach(n => s.L.push({ ...n, t: n.t + t })); s.secs.push({ p, t }); t += p.len;
    }
    s.len = s.R.len = s.L.len = t; number(s); s.ev = merge(s.R, s.L); s.evR = merge(s.R, null); s.lessons = plan(s); return s;
  }
  const number = s => { s.R.forEach((n, i) => n.i = i); s.L.forEach((n, i) => n.i = i); };
  /* Уроки складаються самі: новий шматочок — чотири проходи, знайомий — пропускаємо, пари склеюємо */
  function plan(s) {
    const seen = new Set(), out = [], names = L => L.map(n => n.m + ':' + n.d);
    const known = a => { const ok = [true]; for (let i = 0; i < a.length; i++) if (ok[i]) for (let j = i + 2; j <= a.length; j++) if (seen.has(a.slice(i, j).join(' '))) ok[j] = true; return !!ok[a.length]; };
    const fresh = L => { const a = names(L); if (a.length < 2 || known(a)) return false; seen.add(a.join(' ')); return true; };
    const hand = (p, h) => { // h: 'R' | 'L'
      const src = p[h], st = [], key = p[h === 'R' ? 'rk' : 'lk'], cs = key ? [[0, line(key).len]] : chunks(src); let prev = null;
      cs.forEach(([a, b], i) => {
        const c = shift(src, a, b), loop = p.loop === i && h === 'R'; // «по колу, без зупинки»
        if (!fresh(c) && !loop) { prev = null; return; }
        const at = p.t + a; if (loop) { st.push({ hand: h, at, ev: ev1(c, h), passes: ['fade'], loop: 1 }); return; }
        st.push({ hand: h, at, ev: ev1(c, h), passes: h === 'R' ? ['listen', 'hot', 'fade', 'blind'] : ['listen', 'hot', 'fade'] });
        if (prev) { const j = shift(src, prev[0], b); if (h === 'R') for (const q of [prev[2], st[st.length - 1]]) if (out.length || st.indexOf(q)) q.passes = ['listen', 'hot', 'fade']; st.push({ hand: h, at: p.t + prev[0], ev: ev1(j, h), passes: h === 'R' ? ['blind'] : ['fade'], join: 1 }); prev = null; } else prev = [a, b, st[st.length - 1]];
      }); return st;
    };
    const ev1 = (c, h) => h === 'R' ? merge(c, null) : merge(null, c);
    const both = p => { // двома руками — порціями приблизно по 8–16 ударів, уздовж шматочків правої
      if (!p.R.length || !p.L.length) return []; const out = []; let a = 0;
      const ends = p.cut || chunks(p.R).map(c => c[1]); ends[ends.length - 1] = p.len;
      ends.forEach((b, i) => { const n = merge(p.R, p.L, a, b), rest = ends[i + 1] && merge(p.R, p.L, b, ends[i + 1]).length; if (!p.cut && rest && n.length < 7 && n.length + rest <= 16) return; if (n.length) out.push({ hand: 'B', at: p.t + a, ev: n, passes: out.length ? ['hot', 'fade'] : ['listen', 'hot', 'fade'] }); a = b; });
      return out;
    };
    if (s.woven) for (const p of s.parts) out.push({ id: p.id, name: p.name, hint: p.hint, parts: [p.id], steps: [...hand(p, 'R'), ...hand(p, 'L'), ...both(p)], p });
    else {
      const ord = (s.first || s.parts.map(p => p.id)).map(id => s.parts.find(p => p.id === id));
      for (const p of ord) { const st = hand(p, 'R'); if (st.length) out.push({ id: p.id, name: p.name, hint: p.hint, parts: [p.id], steps: st, p }); }
      for (const p of ord) { const st = [...hand(p, 'L'), ...both(p)]; if (st.length) out.push({ id: p.id + '-2', name: p.name + ' двома руками', hint: 'Додається лівий берег', parts: [p.id], steps: st, two: 1, p }); }
    }
    return out.filter(l => l.steps.length);
  }
  // своя мелодія, почута з піаніно або надіслана другом: n = [[клавіша, секунди], …]
  function fromHeard(o) {
    const chunk = []; let i = 0; while (i < o.n.length) { const k = o.n.length - i <= 6 ? o.n.length - i : 4; chunk.push(o.n.slice(i, i + k)); i += k; }
    const s = { id: o.id, title: o.title, by: o.from ? 'Мелодія від друга' : 'Своя мелодія', what: o.n.length + ' звуків', own: o, bpm: 60, slow: 60, bar: 4, sky: 'own', fr: {}, fl: {}, parts: [{ id: 'a', name: 'Мелодія', hint: 'Шматочок за шматочком', cue: '', dyn: .6, R0: chunk }] };
    let t = 0; const p = s.parts[0]; p.R = []; chunk.forEach((c, k) => c.forEach(([m, d]) => { p.R.push({ m, d, t, k }); t += d; })); p.L = []; p.R.len = p.L.len = p.len = t; p.t = 0;
    s.R = p.R.map(n => ({ ...n })); s.L = []; s.secs = [{ p, t: 0 }]; s.len = s.R.len = s.L.len = t; number(s); s.ev = merge(s.R, s.L); s.evR = s.ev; s.lessons = plan(s); return s;
  }
  SONGS.forEach(build);
  Object.assign(root, { SONGS, songFromHeard: fromHeard, noteToMidi: midi, songLine: line, songMerge: merge });
})(typeof window !== 'undefined' ? window : globalThis);
