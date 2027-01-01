// node tests/test.js  – Soll-Tabelle hier bewusst nochmals von Hand, unabhängig von strategie.js
const assert = require('assert'), S = require('../strategie.js'), { Spiel } = require('../spiel.js');
const K = (...r) => r.map(x => ({ r: String(x), s: 0 })), alle = { D: true, P: true, R: true };
const zug = (h, d, o = alle, das = true) => S.richtig(K(...h), K(d)[0], o, das).zug;
const up = ['2','3','4','5','6','7','8','9','10','A']; let n = 0;
const reihe = (h, soll, o, das) => [...soll].forEach((c, i) => { assert.equal(zug(h, up[i], o, das), c, `${h} gegen ${up[i]}`); n++; });
// Zugfolge 2 3 4 5 6 7 8 9 10 A
reihe(['A','A'],'PPPPPPPPPP'); reihe([10,10],'SSSSSSSSSS'); reihe(['J','K'],'SSSSSSSSSS');
reihe([9,9],'PPPPPSPPSS'); reihe([8,8],'PPPPPPPPPP'); reihe([7,7],'PPPPPPHHHH');
reihe([6,6],'PPPPPHHHHH'); reihe([5,5],'DDDDDDDDHH'); reihe([4,4],'HHHPPHHHHH');
reihe([3,3],'PPPPPPHHHH'); reihe([2,2],'PPPPPPHHHH');
reihe([6,6],'HPPPPHHHHH',alle,false); reihe([4,4],'HHHHHHHHHH',alle,false); reihe([3,3],'HHPPPPHHHH',alle,false); reihe([2,2],'HHPPPPHHHH',alle,false);
reihe(['A',9],'SSSSSSSSSS'); reihe(['A',8],'SSSSDSSSSS'); reihe(['A',7],'DDDDDSSHHH'); reihe(['A',6],'HDDDDHHHHH');
reihe(['A',5],'HHDDDHHHHH'); reihe(['A',4],'HHDDDHHHHH'); reihe(['A',3],'HHHDDHHHHH'); reihe(['A',2],'HHHDDHHHHH');
reihe([10,7],'SSSSSSSSSS'); reihe([10,6],'SSSSSHHRRR'); reihe([10,5],'SSSSSHHHRH'); reihe([10,4],'SSSSSHHHHH');
reihe([10,3],'SSSSSHHHHH'); reihe([10,2],'HHSSSHHHHH'); reihe([6,5],'DDDDDDDDDD'); reihe([6,4],'DDDDDDDDHH');
reihe([5,4],'HDDDDHHHHH'); reihe([5,3],'HHHHHHHHHH'); reihe([3,2],'HHHHHHHHHH'); reihe([10,8],'SSSSSSSSSS');
const nix = {};
reihe([5,3,3],'HHHHHHHHHH',nix); reihe(['A',3,4],'SSSSSSSHHH',nix); reihe(['A',4,4],'SSSSSSSSSS',nix); reihe(['A',2,4],'HHHHHHHHHH',nix);
reihe([5,5,6],'SSSSSHHHHH',nix); reihe(['A','A'],'HHHHHHHHHH',nix); reihe([8,8],'SSSSSHHHHH',nix); reihe(['A',5,5],'SSSSSSSSSS',nix);
// Ablauf mit gestecktem Schuh (gezogen wird Spieler, Dealer offen, Spieler, Dealer verdeckt, dann weiter)
const mit = (karten, regeln) => { const s = new Spiel(regeln); s.schuh = Array(200).fill(0).map(() => K(5)[0]).concat(K(...karten).reverse()); s.start(); return s; };
let s = mit(['A',9,'K',9]); assert.equal(s.ergebnis.total, 15);
s = mit(['A','A','K','K']); assert.equal(s.phase,'versicherung'); s.versichern(true); assert.equal(s.ergebnis.total, 10);
s = mit([10,'A',9,'K']); s.versichern(false); assert.equal(s.ergebnis.total,-10);
s = mit([10,10,6,7]); s.zug('R'); assert.equal(s.ergebnis.total,-5);
s = mit([10,10,9,'A']); assert.equal(s.ergebnis.total,-10);           // Dealer hat Blackjack mit offener 10
s = mit([10,6,9,'A',10,9]); s.zug('S'); assert.equal(s.dealer.length,3); // zieht bei weicher 17
s = mit(['A',6,'A',10,'K',9,10]); s.zug('P'); assert.equal(s.phase,'ende'); assert.equal(s.haende[0].gewinn,10); // 21 nach Teilen: 1:1
s = mit([8,6,8,10,8,8,3,10,2,9]); s.zug('P'); assert.equal(s.haende.length,2); s.zug('P'); assert.equal(s.haende.length,3); s.zug('S'); s.zug('S'); s.zug('P'); assert.equal(s.haende.length,4); assert.equal(s.optionen().R,false); assert.equal(s.optionen().P,false);
s = mit([8,6,8,10,3,3],{das:false}); s.zug('P'); assert.equal(s.optionen().D,false);
console.log('ok', n, 'Tabellenfälle und Ablauf');
