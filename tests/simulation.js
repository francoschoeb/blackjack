// nice -n 15 node tests/simulation.js [Hände]  – spielt die Strategie mit dem echten Spielablauf
const { Spiel } = require('../spiel.js'); const N = +(process.argv[2] || 5e6);
const s = new Spiel(); let t = 0, q = 0;
for (let i = 0; i < N; i++) { s.start(); if (s.phase === 'versicherung') s.versichern(false); while (s.phase === 'spieler') s.zug(s.richtig().zug); const g = s.ergebnis.total / 10; t += g; q += g * g; }
const m = t / N; console.log(`Hausvorteil ${(-m * 100).toFixed(3)} % ± ${(Math.sqrt((q / N - m * m) / N) * 100).toFixed(3)}`);
