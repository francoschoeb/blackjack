// Merksatz je Tabellenzeile und Begründung je Entscheid, in einfachen Worten.
(function (g) {
  const S = g.Strategie || require('./strategie.js');
  // Dealer überkauft sich, in % (gerechnet mit tests/rechner.js: steht bei jeder 17)
  const BUST = { 2: 35, 3: 37, 4: 40, 5: 42, 6: 42, 7: 26, 8: 24, 9: 23, 10: 21, A: 12 };
  const NAME = { H: 'Karte', S: 'Stehen', D: 'Verdoppeln', P: 'Teilen', R: 'Aufgeben' };
  const dn = s => s === 'A' ? 'einem Ass' : 'einer ' + s;      // mit …
  const gg = s => s === 'A' ? 'ein Ass' : 'eine ' + s;         // gegen …

  function merksatz(tab, zeile, regeln) {
    const das = regeln.das, auf = regeln.aufgeben;
    if (tab === 'paar') return {
      'A,A': 'Asse: teilen gegen 2 bis 10. Gegen ein Ass nur Karte.', '10,10': 'Zehner: nie teilen, immer stehen.',
      '9,9': 'Neuner: teilen gegen 2 bis 6, 8 und 9. Stehen gegen 7, 10 und Ass.', '8,8': auf ? 'Achter: teilen gegen 2 bis 9, aufgeben gegen 10, Karte gegen Ass.' : 'Achter: teilen gegen 2 bis 9, sonst Karte.',
      '7,7': 'Siebner: teilen gegen 2 bis 7, sonst Karte.', '6,6': `Sechser: teilen gegen ${das ? 2 : 3} bis 6, sonst Karte.`,
      '5,5': 'Fünfer: nie teilen. Spiel sie wie harte 10.', '4,4': das ? 'Vierer: teilen nur gegen 5 und 6, sonst Karte.' : 'Vierer: nie teilen, immer Karte.',
      '3,3': `Dreier: teilen gegen ${das ? 2 : 4} bis 7, sonst Karte.`, '2,2': `Zweier: teilen gegen ${das ? 2 : 4} bis 7, sonst Karte.`,
    }[zeile];
    if (tab === 'weich') return {
      'A,9': 'Weiche 20: immer stehen.', 'A,8': 'Weiche 19: immer stehen.',
      'A,7': 'Weiche 18: verdoppeln gegen 3 bis 6, stehen gegen 2, 7 und 8, sonst Karte.', 'A,6': 'Weiche 17: verdoppeln gegen 3 bis 6, sonst Karte.',
      'A,5': 'Weiche 16: verdoppeln gegen 4 bis 6, sonst Karte.', 'A,4': 'Weiche 15: verdoppeln gegen 4 bis 6, sonst Karte.',
      'A,3': 'Weiche 14: verdoppeln gegen 5 und 6, sonst Karte.', 'A,2': 'Weiche 13: verdoppeln gegen 5 und 6, sonst Karte.',
    }[zeile] || 'Weiche 12: Karte, wenn Teilen nicht geht.';
    return {
      '17': 'Harte 17 und mehr: immer stehen.',
      '16': 'Harte 16: stehen gegen 2 bis 6, ' + (auf ? 'aufgeben gegen 9 und 10, ' : '') + 'sonst Karte.',
      '15': 'Harte 15: stehen gegen 2 bis 6, ' + (auf ? 'aufgeben gegen 10, ' : '') + 'sonst Karte.',
      '14': 'Harte 14: stehen gegen 2 bis 6, ' + (auf ? 'aufgeben gegen 10, ' : '') + 'sonst Karte.', '13': 'Harte 13: stehen gegen 2 bis 6, sonst Karte.',
      '12': 'Harte 12: stehen gegen 4 bis 6, sonst Karte.', '11': 'Harte 11: verdoppeln gegen 2 bis 9, sonst Karte.',
      '10': 'Harte 10: verdoppeln gegen 2 bis 9, sonst Karte.', '9': 'Harte 9: verdoppeln gegen 3 bis 6, sonst Karte.',
      '8': 'Harte 8 und weniger: immer Karte.',
    }[zeile];
  }

  function grund(e, karten, opt, regeln) {
    const r = S.rang(karten[0]), c = S.istPaar(karten) && !opt.P && S.PAARE[r + ',' + r][S.SPALTEN.indexOf(e.spalte)], voll = c === 'Y' || (c === 'V' && regeln.das);
    return (voll ? (opt.knapp ? 'Zum Teilen reichen deine Chips nicht. ' : 'Die App teilt nur bis vier Hände. ') : '') + begruendung(e, karten, opt, regeln);
  }
  function begruendung(e, karten, opt, regeln) {
    const das = regeln.das;
    const { t, weich } = S.summe(karten), d = e.spalte, schwach = +d <= 6, b = BUST[d], paar = S.istPaar(karten) ? S.rang(karten[0]) : null;
    const ueber = Math.round(Math.max(0, 13 - (21 - t)) / 13 * 100); // harte Hand: Anteil Karten, die überkaufen
    if (e.zug === 'P') {
      if (paar === 'A') return 'Zusammen zählen zwei Asse nur 12. Einzeln beginnt jede Hand mit 11, dem besten Start.';
      if (paar === '8') return schwach || d === '7' || d === '8' ? '16 ist die schlechteste Summe. Mit einer 8 beginnt jede Hand besser.' : '16 ist die schlechteste Summe. Zwei Hände ab 8 verlieren auf Dauer weniger als eine 16.';
      if (paar === '9') return schwach ? `18 ist gut, aber der Dealer überkauft sich mit ${dn(d)} in rund ${b} %. Zwei Hände ab 9 bringen mehr.` : `18 reicht gegen ${gg(d)} oft nicht. Zwei Hände ab 9 schneiden besser ab.`;
      if (schwach) return `Der Dealer überkauft sich mit ${dn(d)} in rund ${b} %. Mit zwei Händen nutzt du das besser als mit ${t}.`;
      return `Mit ${dn(d)} landet der Dealer oft bei 17. Zwei Hände ab ${paar} schneiden besser ab als eine mit ${t}.`;
    }
    if (e.zug === 'R') return `Mit ${t} gegen ${gg(d)} verlierst du auf Dauer mehr als die Hälfte des Einsatzes. Aufgeben kostet genau die Hälfte.`;
    if (paar && opt.P && e.zug !== 'D') {
      if (paar === '10') return '20 verliert selten. Teilen macht aus einer sehr guten Hand zwei mittlere.';
      if (paar === '9') return d === '7' ? 'Der Dealer landet mit einer 7 am häufigsten bei 17, deine 18 schlägt das.' : `Gegen ${gg(d)} verlieren zwei Hände ab 9 mehr als eine 18.`;
      if (S.PAARE[paar + ',' + paar] && S.PAARE[paar + ',' + paar][S.SPALTEN.indexOf(d)] === 'V' && !das) return 'Ohne Verdoppeln nach dem Teilen lohnt sich das Teilen hier nicht.';
      if (paar === '4') return 'Eine Hand ab 8 ist ein besserer Start als zwei Hände ab 4.';
      if (paar === 'A' || paar === '8') return 'Nicht teilen: Hat der Dealer Blackjack, verlierst du beide Einsätze.';
      if (paar === '7' && d === '10' && regeln.aufgeben) return 'Eine dritte 7 zahlt zusätzlich 1:1. Darum ist Karte hier besser als Aufgeben.';
      if (paar !== '5') return `Der Dealer ist mit ${dn(d)} stark. Zwei schwache Hände verlieren zusammen mehr als eine.`;
    }
    if (e.zug === 'D') {
      if (weich) return `Keine Karte kann dich überkaufen, und der Dealer überkauft sich mit ${dn(d)} in rund ${b} %. Darum jetzt mehr einsetzen.`;
      const zehn = `Fast jede dritte Karte zählt 10 und bringt dich auf ${t + 10}.`;
      return schwach ? `${zehn} Der Dealer ist mit ${dn(d)} schwach.` : `${zehn} Das ist auch gegen ${gg(d)} ein Vorteil.`;
    }
    const nichtD = (e.code === 'D' || e.code === 'Ds') ? (opt.knapp ? 'Zum Verdoppeln reichen deine Chips nicht. ' : karten.length > 2 ? 'Verdoppeln geht nur mit zwei Karten. ' : 'Verdoppeln ist hier nicht erlaubt. ') : '';
    const nichtR = !weich && regeln.aufgeben && !opt.R && (S.AUFGEBEN[t] || []).includes(d) ? (karten.length === 2 ? 'Nach dem Teilen kannst du nicht aufgeben. ' : 'Aufgeben geht nur mit den ersten zwei Karten. ') : '';
    if (e.zug === 'S') {
      if (weich) return t >= 19 ? nichtD + `${t} ist stark. Eine weitere Karte macht die Hand meistens schlechter.` : nichtD + (schwach ? `18 ist gut genug, und der Dealer ist mit ${dn(d)} schwach.` : `18 hält gegen ${gg(d)} gut mit. Eine weitere Karte macht die Hand eher schlechter.`);
      if (t >= 17) return `Die nächste Karte würde dich in rund ${ueber} % der Fälle überkaufen.`;
      return `Der Dealer überkauft sich mit ${dn(d)} in rund ${b} %. Lass ihn das Risiko tragen.`;
    }
    if (weich) return nichtD + (t === 18 ? `18 ist gegen ${gg(d)} zu wenig, und keine Karte kann dich überkaufen.` : `Keine Karte kann dich überkaufen, weil das Ass auch als 1 zählt. ${t} allein ist zu wenig.`);
    if ((t === 10 || t === 11) && !schwach && !nichtD) return `Nicht verdoppeln: Hat der Dealer Blackjack, verlierst du den doppelten Einsatz.`;
    if (t <= 11) return nichtD + `Keine Karte kann dich überkaufen.` + (!nichtD && (t === 9 || t === 10) ? (schwach ? ` Zum Verdoppeln ist der Dealer mit ${dn(d)} nicht schwach genug.` : ` Zum Verdoppeln ist der Dealer mit ${dn(d)} zu stark.`) : '');
    if (schwach) return `Nur Zehnerkarten überkaufen dich, rund ${ueber} %. Der Dealer ist mit ${dn(d)} noch nicht schwach genug zum Stehen.`;
    return nichtR + `Der Dealer überkauft sich mit ${dn(d)} nur in rund ${b} %. Wer mit ${t} steht, gewinnt nur dann.`;
  }
  // Nebenwette Bust Bonus mit 2:1 (Winterthur): lohnt sich ab 33,3 %, gesetzt wird erst, wenn die Dealerkarte offen liegt
  const wette = d => 'bei 2:1: ' + (BUST[d] * 3 > 100 ? 'ja' : 'nein');
  const bust = (d, gekauft) => `<p class="bust">${gekauft ? `Bust Bonus <b>${gekauft}</b>. ` : ''}Mit ${d === 'A' ? 'Ass' : d} überkauft: <b>${BUST[d]} %</b>${gekauft ? (BUST[d] * 3 > 100 ? ', genug' : ', zu wenig') : '. Bust Bonus ' + wette(d)}.</p>`;
  const bustKurz = d => `<span class="bust"> überkauft: <b>${BUST[d]} %</b>. Bust Bonus ${wette(d)}</span>`;
  // Hinweis zu Beginn der Runde, wenn der Einsatz über dem Plan liegt
  function einsatzHinweis(einsatz, chips, vorher) { // vorher: { einsatz, gewinn } der letzten Runde
    const plan = S.einsatzPlan(chips); if (einsatz <= plan) return '';
    const erhoeht = vorher && einsatz > vorher.einsatz;
    return `<p class="schlecht">Einsatz ${einsatz} ist zu hoch, der Plan sagt ${plan}.</p><p>` + (erhoeht && vorher.gewinn < 0 ? 'Nach einem Verlust erhöhen holt nichts zurück. Die nächste Hand ist nicht besser als die letzte.' : erhoeht && vorher.gewinn > 0 ? 'Ein Gewinn macht die nächste Hand nicht besser. Erhöhe erst, wenn genug Chips da sind.' : 'So sind deine Chips nach wenigen schlechten Händen weg.') + '</p>';
  }
  g.Erklaerung = { einsatzHinweis, merksatz, grund, bust, bustKurz, NAME, BUST, gg };
  if (typeof module !== 'undefined') module.exports = g.Erklaerung;
})(typeof globalThis !== 'undefined' ? globalThis : this);
