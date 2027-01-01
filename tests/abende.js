// nice -n 15 node tests/abende.js [Abende] [Hände je Abend] – ganze Abende mit begrenzten Chips, je Einsatzregel
const { Spiel } = require('../spiel.js'); const N = +(process.argv[2] || 4000), H = +(process.argv[3] || 120);
const f5 = x => Math.max(5, Math.floor(x / 5) * 5);
const REGELN = {
  'immer 5': () => 5, 'immer 10': () => 10, 'immer 20': () => 20,
  'Chips/20': c => f5(c / 20), 'Chips/30': c => f5(c / 30),
  'nach Gewinn 5-10-15': (c, z) => 5 * (1 + Math.min(2, z.g)), 'nach Verlust verdoppeln': (c, z) => 5 * 2 ** Math.min(5, z.v),
};
for (const start of [100, 150, 200]) for (const [name, regel] of Object.entries(REGELN)) {
  const s = new Spiel(), enden = []; let pleite = 0, umsatz = 0, plus = 0;
  for (let a = 0; a < N; a++) {
    let c = start, z = { g: 0, v: 0 }, i = 0;
    for (; i < H && c >= 5; i++) {
      s.einsatz = Math.min(regel(c, z), Math.floor(c / 5) * 5); s.chips = c; s.start(); umsatz += s.einsatz;
      if (s.phase === 'versicherung') s.versichern(false); while (s.phase === 'spieler') s.zug(s.richtig().zug);
      const g = s.ergebnis.total; c += g; if (g > 0) z = { g: z.g + 1, v: 0 }; else if (g < 0) z = { g: 0, v: z.v + 1 };
    }
    if (c < 5) pleite++; if (c > start) plus++; enden.push(c);
  }
  enden.sort((a, b) => a - b); const q = p => enden[Math.floor(p * N)], m = enden.reduce((a, b) => a + b) / N - start;
  console.log(`${start} ${name.padEnd(24)} leer ${(pleite / N * 100).toFixed(1).padStart(5)} %  im Plus ${(plus / N * 100).toFixed(0)} %  Mittel ${m.toFixed(1)}  10% ${q(.1)}  Mitte ${q(.5)}  90% ${q(.9)}  Umsatz ${(umsatz / N).toFixed(0)}`);
}
