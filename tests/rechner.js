// node tests/rechner.js [winterthur|usa] [decks]  – rechnet die Basisstrategie aus den Tischregeln, unabhängig von strategie.js
// Erwartungswert je Zug für jede Starthand; Karten der Hand und des Dealers sind aus dem Schuh entfernt.
const REGELN = {
  winterthur: { h17: false, peek: false, frueh: true, aufAss: false, drilling: true },
  usa: { h17: true, peek: true, frueh: false, aufAss: true, drilling: false },
};
const UP = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
function rechne(R, decks = 6, das = true) {
  const erg = {}; // 'hart|16|10' -> { S, H, D, P, R }
  const voll = [0, ...Array(9).fill(4 * decks), 16 * decks];
  const dealer = (n, up) => { // Verteilung 17..21, Bust, Blackjack; zieht ohne Zurücklegen
    const aus = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0, bj: 0 };
    const geh = (t, ass, k, p, tot) => {
      const w = ass && t + 10 <= 21 ? t + 10 : t;
      if (k === 2 && w === 21) { aus.bj += p; return; }
      if (w > 21) { aus.bust += p; return; }
      if (k > 1 && (w > 17 || (w === 17 && !(R.h17 && w !== t)))) { aus[w] += p; return; }
      for (let c = 1; c <= 10; c++) if (n[c]) { const q = n[c] / tot; n[c]--; geh(t + c, ass || c === 1, k + 1, p * q, tot - 1); n[c]++; }
    };
    geh(up, up === 1, 1, 1, n.reduce((a, b) => a + b, 0));
    return aus;
  };
  for (const up of UP) for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
    if (a === 1 && b === 10) continue;
    const n = [...voll]; n[up]--; n[a]--; n[b]--;
    const tot = n.reduce((x, y) => x + y, 0), roh = dealer(n, up), bj = roh.bj;
    const d = { ...roh }; if (R.peek) { for (const k in d) d[k] /= 1 - bj; d.bj = 0; }
    // Nach der Prüfung des Dealers ist die nächste Karte leicht anders verteilt: Die verdeckte Karte ist keine 10 bzw. kein Ass
    const p = n.map(x => x / tot);
    if (R.peek && (up === 10 || up === 1)) { const v = up === 10 ? 1 : 10; for (let c = 1; c <= 10; c++) p[c] = n[c] / (tot - 1) * (1 - (c === v ? 0 : 1 / (tot - n[v]))); }
    const steh = t => { let e = d.bust - d.bj; for (let x = 17; x <= 21; x++) e += d[x] * Math.sign(t - x); return e; };
    const memo = {}, wert = (t, as) => as && t + 10 <= 21 ? t + 10 : t;
    const stehT = (t, as) => t > 21 ? -1 : steh(wert(t, as));
    const karte = (t, as) => { const k = t + (as ? 'a' : ''); if (memo[k] !== undefined) return memo[k]; let e = 0; for (let c = 1; c <= 10; c++) { const u = t + c, s = as || c === 1; e += p[c] * (u > 21 ? -1 : Math.max(stehT(u, s), wert(u, s) === 21 ? -9 : karte(u, s))); } return memo[k] = e; };
    const doppelt = (t, as) => { let e = 0; for (let c = 1; c <= 10; c++) e += p[c] * 2 * stehT(t + c, as || c === 1); return e; };
    const t = a + b, as = a === 1, z = { S: stehT(t, as), H: karte(t, as), D: doppelt(t, as) };
    if (R.drilling && a === 7 && b === 7) z.H += p[7]; // 7-7-7 zahlt zusätzlich 1:1
    if (a === b) {
      let x = 0;
      for (let c = 1; c <= 10; c++) if (c !== a || a === 1) { const u = a + c, s = as || c === 1; x += p[c] * (a === 1 ? stehT(u, true) : Math.max(stehT(u, s), karte(u, s), das ? doppelt(u, s) : -9)); }
      if (a !== 1) { const ohne = Math.max(stehT(2 * a, false), karte(2 * a, false), das ? doppelt(2 * a, false) : -9); x = Math.max(x + p[a] * ohne, x / (1 - 2 * p[a]) > ohne / 2 ? x / (1 - 2 * p[a]) : -9); }
      z.P = 2 * x;
    }
    if (up !== 1 || R.aufAss) z.R = -0.5; // früh: auch bei Blackjack des Dealers nur die Hälfte; spät: nach dessen Prüfung
    const key = (a === b ? `paar|${a === 1 ? 'A' : a},${a === 1 ? 'A' : a}` : as ? `weich|A,${b}` : `hart|${t >= 17 ? 17 : t <= 8 ? 8 : t}`) + '|' + (up === 1 ? 'A' : up);
    const g = a === b ? 1 : voll[a] * voll[b], e = erg[key] || (erg[key] = { g: 0 });
    for (const k in z) e[k] = (e[k] || 0) + z[k] * g; e.g += g;
  }
  for (const e of Object.values(erg)) { for (const k in e) if (k !== 'g') e[k] /= e.g; delete e.g; }
  return erg;
}
const beste = e => Object.entries(e).sort((x, y) => y[1] - x[1]);
module.exports = { rechne, beste, REGELN, UP };
if (require.main === module) {
  const [, , wer = 'winterthur', decks = 6] = process.argv, erg = rechne(REGELN[wer], +decks);
  const zeilen = [...new Set(Object.keys(erg).map(k => k.split('|').slice(0, 2).join('|')))].sort();
  console.log(wer, decks, 'Decks\n' + ' '.repeat(14) + UP.map(u => (u === 1 ? 'A' : String(u)).padEnd(4)).join(''));
  for (const z of zeilen) console.log(z.padEnd(14) + UP.map(u => { const b = beste(erg[z + '|' + (u === 1 ? 'A' : u)]); return (b[0][0] + (b[0][0] === 'D' ? (b.find(x => x[0] === 'S' || x[0] === 'H')[0] === 'S' ? 's' : '') : '')).padEnd(4); }).join(''));
  console.log('Knapp (unter 0,01 Einsatz):'); for (const k in erg) { const b = beste(erg[k]); if (b[0][1] - b[1][1] < .01) console.log(' ', k, b.slice(0, 2).map(x => x[0] + ' ' + x[1].toFixed(4)).join('  ')); }
}
