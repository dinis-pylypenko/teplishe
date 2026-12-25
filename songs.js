/* Мелодії. Усі — суспільне надбання.
   Запис: "C5:1" — клавіша:тривалість у чвертях; "C5+A3" — дві руки разом; "/Am" — м'який акорд супроводу в концерті. */
(function (root) {
  'use strict';
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); return PC[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1); };
  const CH = {
    C: 'C4 E4 G4', G: 'B3 D4 G4', Am: 'A3 C4 E4', F: 'A3 C4 F4', Em: 'B3 E4 G4', E: 'B3 E4 G#4', G7: 'B3 F4 G4', Dm: 'A3 D4 F4',
    'Am/G': 'G3 C4 E4', 'Am/E': 'E3 A3 C4', C7: 'C4 E4 A#4', 'C/G': 'G3 C4 E4'
  };
  const P = str => str.trim().split(/\s+/).map(t => {
    const [a, ch] = t.split('/').length > 2 ? [t.split('/')[0], t.split('/').slice(1).join('/')] : t.split('/');
    const [n, d] = a.split(':'); const e = { m: n.split('+').map(midi), d: +d || 1 };
    if (ch) e.c = CH[ch].split(' ').map(midi); return e;
  });
  const five = { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 };

  const bar = (b, c) => `C5${b ? '+' + b : ''}:1${c ? '/' + c : ''} B4:.5 C5:.5 A4:1`;
  const both = [['A3', 'Am'], ['G3', 'Am/G'], ['F3', 'F'], ['E3', 'Am/E']];

  const SONGS = [
    { id: 'shchedryk', title: 'Щедрик', by: 'Микола Леонтович, 1916', what: '3 клавіші', bpm: 100,
      fingers: { 69: 1, 71: 2, 72: 3, 57: 1, 55: 2, 53: 3, 52: 4 }, segs: [[69, 76]],
      steps: [
        { say: 'Чотири удари — і це вже «Щедрик»', notes: P(bar()), passes: ['listen', 'hot', 'fade', 'blind'] },
        { say: 'Те саме по колу, без зупинки', notes: P(bar() + ' ' + bar() + ' ' + bar()), passes: ['fade'], rhythm: 1 },
        { say: 'Тепер ліва рука: чотири кроки вниз', left: 1, notes: P('A3:3 G3:3 F3:3 E3:3'), segs: [[52, 60]], passes: ['listen', 'hot', 'fade'] },
        { say: 'Обидві руки. Бас — разом із першим ударом', two: 1, notes: P(both.map(([b]) => bar(b)).join(' ')), segs: [[52, 57], [69, 76]], passes: ['listen', 'hot', 'fade'] }
      ],
      concert: { segs: [[52, 57], [69, 76]], notes: P([bar(0, 'Am'), bar(), bar(), bar(), ...both.map(([b, c]) => bar(b, c)), ...both.map(([b, c]) => bar(b, c)), 'A4+A3:3/Am'].join(' ')) } },

    { id: 'oda', title: 'Ода до радості', by: 'Людвіг ван Бетховен', what: '5 клавіш, рука на місці', bpm: 112, fingers: five, segs: [[60, 71]],
      parts: ['E4:1/C E4:1 F4:1 G4:1', 'G4:1/G F4:1 E4:1 D4:1', 'C4:1/C C4:1 D4:1 E4:1', 'E4:1.5/G D4:.5 D4:2',
              'E4:1/C E4:1 F4:1 G4:1', 'G4:1/G F4:1 E4:1 D4:1', 'C4:1/C C4:1 D4:1 E4:1', 'D4:1.5/G C4:.5 C4:2/C'], learn: [0, 1, 2, 3, 7] },

    { id: 'jingle', title: 'Дзвіночки', by: 'Jingle Bells', what: '5 клавіш', bpm: 132, fingers: five, segs: [[60, 71]],
      parts: ['E4:1/C E4:1 E4:2 E4:1 E4:1 E4:2', 'E4:1 G4:1 C4:1.5 D4:.5 E4:4', 'F4:1/F F4:1 F4:1.5 F4:.5 F4:1/C E4:1 E4:1 E4:.5 E4:.5', 'E4:1/G D4:1 D4:1 E4:1 D4:2 G4:2',
              'E4:1/C E4:1 E4:2 E4:1 E4:1 E4:2', 'E4:1 G4:1 C4:1.5 D4:.5 E4:4', 'F4:1/F F4:1 F4:1.5 F4:.5 F4:1/C E4:1 E4:1 E4:.5 E4:.5', 'G4:1/G G4:1 F4:1 D4:1 C4:4/C'], learn: [0, 1, 2, 3, 7] },

    { id: 'canon', title: 'Канон', by: 'Йоганн Пахельбель', what: 'повільні кроки вниз', bpm: 66, segs: [[62, 76]],
      parts: ['E5:2/C D5:2/G C5:2/Am B4:2/Em', 'A4:2/F G4:2/C A4:2/F B4:2/G', 'C5:2/C B4:2/G A4:2/Am G4:2/Em', 'F4:2/F E4:2/C F4:2/F D4:2/G', 'C5:4/C'], learn: [0, 1, 2, 3] },

    { id: 'silent', title: 'Тиха ніч', by: 'Франц Грубер', what: 'рука трохи мандрує', bpm: 84, segs: [[60, 77]],
      parts: ['G4:1.5/C A4:.5 G4:1 E4:3', 'G4:1.5 A4:.5 G4:1 E4:3', 'D5:2/G D5:1 B4:3', 'C5:2/C C5:1 G4:3', 'A4:2/F A4:1 C5:1.5 B4:.5 A4:1', 'G4:1.5/C A4:.5 G4:1 E4:3',
              'A4:2/F A4:1 C5:1.5 B4:.5 A4:1', 'G4:1.5/C A4:.5 G4:1 E4:3', 'D5:2/G D5:1 F5:1.5/G7 D5:.5 B4:1', 'C5:3/C E5:3', 'C5:1 G4:1 E4:1 G4:1.5/G7 F4:.5 D4:1', 'C4:3/C'], learn: [0, 2, 3, 4, 8, 9, 10] },

    { id: 'grace', title: 'О благодать', by: 'Amazing Grace', what: '6 білих клавіш', bpm: 76, segs: [[67, 79]],
      parts: ['G4:1 C5:2/C E5:.5 C5:.5 E5:2 D5:1', 'C5:2/F A4:1 G4:2/C', 'G4:1 C5:2/C E5:.5 C5:.5 E5:2 D5:1 G5:5/G', 'E5:1 G5:2/C E5:.5 C5:.5 E5:2 D5:1', 'C5:2/F A4:1 G4:2/C', 'G4:1 C5:2/Am E5:.5 C5:.5 E5:2/G D5:1 C5:3/C'], learn: [0, 1, 2, 3, 5] },

    { id: 'elise', title: 'До Елізи', by: 'Людвіг ван Бетховен', what: 'перші чорні клавіші', bpm: 140, segs: [[60, 76]],
      parts: ['E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 A4:3/Am', 'C4:1 E4:1 A4:1 B4:3/E', 'E4:1 G#4:1 B4:1 C5:3/Am', 'E4:1 E5:1 D#5:1 E5:1 D#5:1 E5:1 B4:1 D5:1 C5:1 A4:3/Am', 'C4:1 E4:1 A4:1 B4:3/E', 'E4:1 C5:1 B4:1 A4:4/Am'], learn: [0, 1, 2, 5] }
  ];

  for (const s of SONGS) if (s.parts) {
    const parts = s.parts.map(P); s.steps = [];
    s.learn.forEach((i, k) => {
      s.steps.push({ say: k ? 'Наступний шматочок' : 'Перший шматочок', notes: parts[i], passes: ['listen', 'hot', 'fade', 'blind'] });
      if (k && k % 2) s.steps.push({ say: 'Склеюємо два шматочки', notes: [...parts[s.learn[k - 1]], ...parts[i]], passes: ['fade'], rhythm: 1 });
    });
    s.concert = { notes: parts.flat() };
  }
  // своя мелодія, почута з піаніно
  function fromHeard(id, title, ev) {
    const lo = Math.min(...ev.map(e => e.m[0])), hi = Math.max(...ev.map(e => e.m[0])), steps = [];
    for (let i = 0, k = 0; i < ev.length; k++) { const n = ev.length - i <= 6 ? ev.length - i : 4; steps.push({ say: k ? 'Наступний шматочок' : 'Перший шматочок', notes: ev.slice(i, i + n), passes: ['listen', 'hot', 'fade', 'blind'] }); i += n; }
    return { id, title, by: 'Своя мелодія', what: ev.length + ' нот', own: 1, bpm: 60, segs: [[lo, hi]], steps, concert: { notes: ev } };
  }
  root.SONGS = SONGS; root.songFromHeard = fromHeard; root.noteToMidi = midi;
})(typeof window !== 'undefined' ? window : globalThis);
