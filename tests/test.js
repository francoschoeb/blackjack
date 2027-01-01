// node tests/test.js  – Soll-Tabelle hier bewusst nochmals von Hand, unabhängig von strategie.js
const assert = require('assert'), S = require('../strategie.js'), { Spiel } = require('../spiel.js');
const K = (...r) => r.map(x => ({ r: String(x), s: 0 })), alle = { D: true, P: true, R: true };
const zug = (h, d, o = alle, das = true) => S.richtig(K(...h), K(d)[0], o, das).zug;
const up = ['2','3','4','5','6','7','8','9','10','A']; let n = 0;
const reihe = (h, soll, o, das) => [...soll].forEach((c, i) => { assert.equal(zug(h, up[i], o, das), c, `${h} gegen ${up[i]}`); n++; });
// Zugfolge 2 3 4 5 6 7 8 9 10 A; gegen Ass kann man nicht aufgeben
reihe(['A','A'],'PPPPPPPPPH'); reihe([10,10],'SSSSSSSSSS'); reihe(['J','K'],'SSSSSSSSSS');
reihe([9,9],'PPPPPSPPSS'); reihe([8,8],'PPPPPPPPRH'); reihe([7,7],'PPPPPPHHHH');
reihe([6,6],'PPPPPHHHHH'); reihe([5,5],'DDDDDDDDHH'); reihe([4,4],'HHHPPHHHHH');
reihe([3,3],'PPPPPPHHHH'); reihe([2,2],'PPPPPPHHHH'); reihe([8,8],'PPPPPPPPHH',{ D: true, P: true });
reihe([6,6],'HPPPPHHHHH',alle,false); reihe([4,4],'HHHHHHHHHH',alle,false); reihe([3,3],'HHPPPPHHHH',alle,false); reihe([2,2],'HHPPPPHHHH',alle,false);
reihe(['A',9],'SSSSSSSSSS'); reihe(['A',8],'SSSSSSSSSS'); reihe(['A',7],'SDDDDSSHHH'); reihe(['A',6],'HDDDDHHHHH');
reihe(['A',5],'HHDDDHHHHH'); reihe(['A',4],'HHDDDHHHHH'); reihe(['A',3],'HHHDDHHHHH'); reihe(['A',2],'HHHDDHHHHH');
reihe([10,7],'SSSSSSSSSS'); reihe([10,6],'SSSSSHHRRH'); reihe([10,5],'SSSSSHHHRH'); reihe([10,4],'SSSSSHHHRH');
reihe([10,3],'SSSSSHHHHH'); reihe([10,2],'HHSSSHHHHH'); reihe([6,5],'DDDDDDDDHH'); reihe([6,4],'DDDDDDDDHH');
reihe([5,4],'HDDDDHHHHH'); reihe([5,3],'HHHHHHHHHH'); reihe([3,2],'HHHHHHHHHH'); reihe([10,8],'SSSSSSSSSS');
// Jedes Feld gegen den Rechner, auch ohne Verdoppeln nach Teilen und ohne Aufgeben
const { rechne, REGELN } = require('./rechner.js'); let verglichen = 0;
for (const das of [true, false]) { const erg = rechne(REGELN.winterthur, 6, das);
  for (const auf of [true, false]) for (const [k, e] of Object.entries(erg)) {
    const [tab, z, d] = k.split('|'), hand = tab === 'hart' ? (z === '17' ? [10, 7] : z === '8' ? [5, 3] : z > 11 ? [10, z - 10] : [z - 2, 2]) : z.split(',');
    const best = Object.entries(e).filter(x => auf || x[0] !== 'R').sort((a, b) => b[1] - a[1])[0][0];
    assert.equal(zug(hand, d, { D: true, P: true, R: auf && d !== 'A' }, das), best, `${k} das ${das} auf ${auf}`); verglichen++;
  } }
const nix = {};
reihe([5,3,3],'HHHHHHHHHH',nix); reihe(['A',3,4],'SSSSSSSHHH',nix); reihe(['A',4,4],'SSSSSSSSSS',nix); reihe(['A',2,4],'HHHHHHHHHH',nix);
reihe([5,5,6],'SSSSSHHHHH',nix); reihe(['A','A'],'HHHHHHHHHH',nix); reihe([8,8],'SSSSSHHHHH',nix); reihe(['A',5,5],'SSSSSSSSSS',nix);
// Ablauf mit gestecktem Schuh (gezogen wird Spieler, Dealer, Spieler, dann weiter; der Dealer zieht zuletzt)
const mit = (karten, regeln) => { const s = new Spiel(regeln); s.schuh = Array(200).fill(0).map(() => K(5)[0]).concat(K(...karten).reverse()); s.start(); return s; };
let s = mit(['A',9,'K']); assert.equal(s.ergebnis.total, 15); assert.equal(s.dealer.length, 1);
s = mit(['A','K','K','A']); assert.equal(s.ergebnis.total, 0); assert.equal(s.dealer.length, 2);
s = mit(['A','K','K',5]); assert.equal(s.ergebnis.total, 15); assert.equal(s.dealer.length, 2);
s = mit(['A','A','K','K']); assert.equal(s.phase,'versicherung'); s.versichern(true); assert.equal(s.ergebnis.total, 10);
s = mit([10,'A',9,'K']); s.versichern(false); assert.equal(s.phase,'spieler'); assert.equal(s.optionen().R,false); s.zug('S'); assert.equal(s.ergebnis.total,-10);
s = mit([10,10,6,'A']); s.zug('R'); assert.equal(s.ergebnis.total,-5); // früh aufgeben: auch bei Blackjack nur die Hälfte
s = mit([6,10,5,10,'A']); s.zug('D'); assert.equal(s.ergebnis.total,-20); // Blackjack des Dealers nimmt den doppelten Einsatz, auch gegen 21
s = mit([10,6,9,'A']); s.zug('S'); assert.equal(s.dealer.length,2); assert.equal(s.ergebnis.total,10); // steht bei weicher 17
s = mit([7,10,7,7,8]); s.zug('H'); assert.equal(s.ergebnis.total,20); // drei Siebner: 1:1 zusätzlich
s = mit([10,6,6,10]); s.zug('H'); assert.equal(s.ergebnis.total,-10); assert.equal(s.dealer.length,1);
s = mit(['A',6,'A','K',9,10,10]); s.zug('P'); assert.equal(s.phase,'ende'); assert.equal(s.haende[0].gewinn,10); // 21 nach Teilen: 1:1
s = mit([8,6,8,8,8,3,10,2,9]); s.zug('P'); assert.equal(s.haende.length,2); s.zug('P'); assert.equal(s.haende.length,3); s.zug('S'); s.zug('S'); s.zug('P'); assert.equal(s.haende.length,4); assert.equal(s.optionen().R,false); assert.equal(s.optionen().P,false);
s = mit([8,6,8,3,3],{das:false}); s.zug('P'); assert.equal(s.optionen().D,false);
// Chips begrenzen Verdoppeln und Teilen; Einsatzplan
{ const k = (karten, chips, einsatz = 5) => { const s = new Spiel(); s.einsatz = einsatz; s.chips = chips; s.schuh = Array(200).fill(0).map(() => K(5)[0]).concat(K(...karten).reverse()); s.start(); return s; };
  s = k([6,6,5,9], 9); assert.equal(s.optionen().D, false); assert.equal(s.optionen().knapp, true); assert.equal(s.richtig().zug, 'H');
  s = k([6,6,5,9], 10); assert.equal(s.optionen().D, true); assert.equal(s.optionen().knapp, false); s.zug('D'); assert.equal(s.frei, 0);
  s = k([8,10,8], 5); assert.equal(s.richtig().zug, 'R'); s.zug('R'); assert.equal(s.ergebnis.total, -2.5);
  s = k([8,9,8], 5); assert.equal(s.richtig().zug, 'R'); s = k([7,10,7], 5); assert.equal(s.richtig().zug, 'H');
  s = k([8,6,8,8,3], 12); s.zug('P'); assert.equal(s.optionen().P, false); assert.equal(s.optionen().knapp, true);
  s = k(['A',5,'K'], 5); assert.equal(s.ergebnis.total, 7.5); s = k([7,10,7,7,8], 20); s.zug('H'); assert.equal(s.ergebnis.total, 10);
  s = k([10,'A',9,10], 5); s.versichern(true); assert.equal(s.versichert, false); s.zug('S'); assert.equal(s.ergebnis.total, -5); // zu wenig Chips zum Versichern
  s = k([8,6,8,8,3,2,10,10,10], 40); s.zug('P'); const c = new Spiel(); assert.equal(c.laden(JSON.parse(JSON.stringify(s.stand()))), true); // gespeicherte Hand läuft gleich weiter
  for (const x of [s, c]) while (x.phase === 'spieler') x.zug('S'); assert.deepEqual([c.haende, c.dealer, c.ergebnis], [s.haende, s.dealer, s.ergebnis]);
  for (const x of [null, {}, { ...k([10,6,5], 9).stand(), dealer: [] }, { ...k([10,6,5], 9).stand(), chips: null }]) assert.equal(new Spiel().laden(x), false);
  // Bust Bonus: nach den Zügen, vor den Karten des Dealers
  const b = (karten, zuege, betrag, chips = 100) => { const s = k([], chips); s.bonusFrage = true; s.schuh = Array(200).fill(0).map(() => K(5)[0]).concat(K(...karten).reverse()); s.start(); if (s.phase === 'versicherung') s.versichern(false); for (const z of zuege) s.zug(z); if (betrag == null) return s; assert.equal(s.phase, 'bonus'); assert.equal(s.dealer.length, 1); assert.equal(s.bonusSetzen(betrag), true); return s; };
  for (const [karten, zuege, betrag, total, dealer] of [
    [[10,6,9,10,10], 'S', 10, 25, 3], [[10,6,9,10,2], 'S', 10, -5, 3], [[10,6,9,10,10], 'S', 0, 5, 3], // überkauft, nicht überkauft, ohne Wette
    [[10,6,6,10,10,10], 'H', 5, 5, 3], [[10,6,6,10], 'H', 0, -5, 1], // eigene Hand überkauft: die Wette läuft weiter
    [['A',6,'K',10,10], '', 5, 17.5, 3], [['A',6,'K'], '', 0, 7.5, 1], [[10,10,9,'A'], 'S', 10, -5, 2], [[10,10,6,6,10], 'R', 5, 7.5, 3]]) { // Blackjack, Blackjack des Dealers, aufgegeben
    s = b(karten, zuege, betrag); assert.equal(s.ergebnis.total, total); assert.equal(s.dealer.length, dealer); }
  s = b([10,6,9,10,10], 'S', null, 12); assert.equal(s.bonusSetzen(10), false); const l = new Spiel(); assert.equal(l.laden(JSON.parse(JSON.stringify(s.stand()))), true); assert.equal(l.bonusSetzen(5), true); assert.equal(l.ergebnis.total, 15);
  s = b([10,6,9,10,10], 'S', null, 9); assert.equal(s.phase, 'ende'); // keine 5 Chips mehr frei
  assert.deepEqual([5,100,150,200,299,300,449,450,599,600,2000].map(S.einsatzPlan), [5,5,5,5,5,10,10,15,15,20,20]); }
console.log('ok', n, 'Tabellenfälle,', verglichen, 'gegen den Rechner, und Ablauf');
