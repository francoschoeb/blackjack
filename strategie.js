// Basisstrategie für Swiss Casino Winterthur (gerechnet mit tests/rechner.js): Daten der vier Tabellen und die Entscheidung daraus. Ohne Oberfläche, auch in Node lauffähig.
(function (g) {
  const SPALTEN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
  const z = s => s.trim().split(/\s+/);
  // R = aufgeben, sonst Karte
  // Y = teilen, V = teilen nur wenn Verdoppeln nach Teilen erlaubt ist (Y/N), N = nicht teilen
  const PAARE = {
    'A,A': z('Y Y Y Y Y Y Y Y Y N'),
    '10,10': z('N N N N N N N N N N'),
    '9,9': z('Y Y Y Y Y N Y Y N N'),
    '8,8': z('Y Y Y Y Y Y Y Y R N'),
    '7,7': z('Y Y Y Y Y Y N N N N'),
    '6,6': z('V Y Y Y Y N N N N N'),
    '5,5': z('N N N N N N N N N N'),
    '4,4': z('N N N V V N N N N N'),
    '3,3': z('V V Y Y Y Y N N N N'),
    '2,2': z('V V Y Y Y Y N N N N'),
  };
  // H = Karte, S = stehen, D = verdoppeln sonst Karte, Ds = verdoppeln sonst stehen
  const WEICH = {
    'A,9': z('S S S S S S S S S S'),
    'A,8': z('S S S S S S S S S S'),
    'A,7': z('S Ds Ds Ds Ds S S H H H'),
    'A,6': z('H D D D D H H H H H'),
    'A,5': z('H H D D D H H H H H'),
    'A,4': z('H H D D D H H H H H'),
    'A,3': z('H H H D D H H H H H'),
    'A,2': z('H H H D D H H H H H'),
  };
  const HART = {
    '17': z('S S S S S S S S S S'),
    '16': z('S S S S S H H H H H'),
    '15': z('S S S S S H H H H H'),
    '14': z('S S S S S H H H H H'),
    '13': z('S S S S S H H H H H'),
    '12': z('H H S S S H H H H H'),
    '11': z('D D D D D D D D H H'),
    '10': z('D D D D D D D D H H'),
    '9': z('H D D D D H H H H H'),
    '8': z('H H H H H H H H H H'),
  };
  const AUFGEBEN = { '16': ['9', '10'], '15': ['10'], '14': ['10'] };
  const TABELLEN = { paar: PAARE, weich: WEICH, hart: HART };

  const wert = k => k.r === 'A' ? 11 : (k.r === 'J' || k.r === 'Q' || k.r === 'K') ? 10 : +k.r;
  const rang = k => k.r === 'A' ? 'A' : String(wert(k));
  function summe(karten) {
    let t = 0, a = 0;
    for (const k of karten) { const w = wert(k); t += w; if (w === 11) a++; }
    while (t > 21 && a) { t -= 10; a--; }
    return { t, weich: a > 0 };
  }
  const istPaar = k => k.length === 2 && wert(k[0]) === wert(k[1]);

  // opt: {D,P,R} = was jetzt erlaubt ist; das = Verdoppeln nach Teilen erlaubt
  function richtig(karten, offen, opt, das) {
    const sp = rang(offen), i = SPALTEN.indexOf(sp), { t, weich } = summe(karten);
    if (istPaar(karten) && opt.P) {
      const zeile = rang(karten[0]) + ',' + rang(karten[0]), code = PAARE[zeile][i];
      if (code === 'Y' || (code === 'V' && das)) return { zug: 'P', tab: 'paar', zeile, spalte: sp, code };
      if (code === 'R' && opt.R) return { zug: 'R', tab: 'paar', zeile, spalte: sp, code };
    }
    // Paare stehen in der Paartabelle; nur 8,8 ohne Teilen (zu wenig Chips) spielt man wie jede 16
    if (!weich && opt.R && (!istPaar(karten) || (t === 16 && !opt.P)) && AUFGEBEN[t] && AUFGEBEN[t].includes(sp)) return { zug: 'R', tab: 'hart', zeile: String(t), spalte: sp, code: 'R' };
    let tab, zeile;
    if (weich) { tab = 'weich'; zeile = t >= 20 ? 'A,9' : t === 12 ? null : 'A,' + (t - 11); }
    else { tab = 'hart'; zeile = t >= 17 ? '17' : t <= 8 ? '8' : String(t); }
    const code = zeile === null ? 'H' : TABELLEN[tab][zeile][i];
    const zug = code === 'D' ? (opt.D ? 'D' : 'H') : code === 'Ds' ? (opt.D ? 'D' : 'S') : code;
    return { zug, tab, zeile, spalte: sp, code };
  }

  // Tabellenfeld, zu dem eine Starthand gehört: Paare immer in der Paartabelle
  function feld(karten, offen) {
    const sp = rang(offen), { t, weich } = summe(karten);
    if (istPaar(karten)) return ['paar', rang(karten[0]) + ',' + rang(karten[0]), sp];
    if (weich) return t >= 21 ? null : ['weich', 'A,' + (t - 11), sp];
    return ['hart', t >= 17 ? '17' : t <= 8 ? '8' : String(t), sp];
  }

  // Einsatzplan: ein Dreissigstel der Chips, auf 5 abgerundet, mindestens 5 (Tischminimum), höchstens 20 (Auswahl der App)
  const EINSAETZE = [5, 10, 15, 20];
  const einsatzPlan = chips => Math.min(20, Math.max(5, Math.floor(chips / 150) * 5));

  g.Strategie = { EINSAETZE, einsatzPlan, SPALTEN, PAARE, WEICH, HART, AUFGEBEN, TABELLEN, wert, rang, summe, istPaar, richtig, feld };
  if (typeof module !== 'undefined') module.exports = g.Strategie;
})(typeof globalThis !== 'undefined' ? globalThis : this);
