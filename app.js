(function () {
  const S = Strategie, E = Erklaerung, $ = id => document.getElementById(id), FARBE = '♠♥♦♣', FNAME = ['Pik', 'Herz', 'Karo', 'Kreuz'];
  const ROT = k => k.s === 1 || k.s === 2, text = '\uFE0E';
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const fr = n => Number.isInteger(n) ? String(n) : n.toFixed(2); // Franken: 7.50
  const vz = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fr(Math.abs(n));

  // --- Speicher (eigener Schlüssel, die Adresse wird mit anderen Apps geteilt)
  const KEY = 'blackjack.v1', LEER = { stat: {}, runden: 0, zuege: 0, einsatzPlan: [0, 0], abend: null, hand: null, bonus: true, richtig: 0, regeln: { das: true, aufgeben: true }, filter: 'alles', schlange: [], nr: 0 };
  let D; try { D = Object.assign({}, LEER, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { D = { ...LEER }; }
  D.stat = { ...D.stat }; D.schlange = [...D.schlange]; D.regeln = { ...LEER.regeln, ...D.regeln };
  const neuerAbend = start => ({ start, chips: start, einsatz: 5, runden: 0 });
  D.abend = D.abend ? { ...D.abend } : neuerAbend(100); D.einsatzPlan = [...D.einsatzPlan];
  const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { } };
  function merken(feld, ok) { // stat: [richtig, falsch, richtig in Folge]
    D.zuege++; if (ok) D.richtig++;
    if (feld) { const k = feld.join('|'), s = D.stat[k] || (D.stat[k] = [0, 0, 0]); ok ? (s[0]++, s[2]++) : (s[1]++, s[2] = 0); einreihen(k, ok, s[2]); }
    sichern();
  }
  // Falsches kommt beim Üben nach 4 bis 6 Händen wieder, einmal richtig nochmals nach 10, danach ist es aus der Schlange
  function einreihen(k, ok, folge) {
    const drin = D.schlange.some(q => q[0] === k); D.schlange = D.schlange.filter(q => q[0] !== k);
    if (!ok) D.schlange.push([k, D.nr + 4 + Math.floor(Math.random() * 3)]); else if (drin && folge < 2) D.schlange.push([k, D.nr + 10]);
  }
  const sitzt = k => D.stat[k] && D.stat[k][2] >= 2, schwach = k => D.stat[k] && D.stat[k][1] > 0 && D.stat[k][2] === 0;
  const FELDER = Object.entries(S.TABELLEN).flatMap(([t, z]) => Object.keys(z).flatMap(r => S.SPALTEN.map(c => [t, r, c])));

  // --- Anzeige
  const WORT = { H: 'Karte', S: 'Stehen', D: 'Verdoppeln', Ds: 'Verdoppeln', Y: 'Teilen', N: 'Nicht teilen', SUR: 'Aufgeben' };
  let tab = 'spielen', loeschen = 0, fokusWunsch = false, neuLaden = false;
  const gesehen = new WeakSet();
  function kartenHTML(karten, w, breite) {
    const n = karten.length, schritt = n > 1 ? Math.min(w + 6, (breite - w) / (n - 1)) : 0;
    return `<div class="reihe" style="--w:${w}px">` + karten.map((k, i) => {
      const m = i ? ` style="margin-left:${schritt - w}px"` : '', neu = gesehen.has(k) ? '' : ' neu';
      gesehen.add(k);
      return `<div class="k${neu}${ROT(k) ? ' rot' : ''}"${m} role="img" aria-label="${FNAME[k.s]} ${k.r}"><b>${k.r}</b><small>${FARBE[k.s]}${text}</small><i>${FARBE[k.s]}${text}</i></div>`;
    }).join('') + '</div>';
  }
  // Reicht die Höhe nicht, weicht zuerst der Bogen
  const SPERRE = window.testSperre ?? 350; let sperreBis = 0, signatur = '';
  function sperren() { sperreBis = Date.now() + SPERRE; } // gegen Doppeltippen, wenn neue Knöpfe unter dem Finger erscheinen
  function fokusHolen() { const k = fokusWunsch && $('knoepfe').querySelector('button:not(:disabled)'); if (k) { fokusWunsch = false; k.focus({ preventScroll: true }); } }
  const setze = (id, h) => { const el = $(id); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } }; // Gleiches nicht neu schreiben: sonst liest VoiceOver es mehrfach vor
  function einpassen() {
    fokusHolen();
    const ansage = $('dealerText').textContent + '. Du: ' + [...$('haende').querySelectorAll('.hand p')].map(p => p.textContent).join('; '); if ($('ansage').textContent !== ansage) $('ansage').textContent = ansage;
    const s = [...$('knoepfe').children].map(b => b.textContent + b.disabled).join(); if (s !== signatur) { signatur = s; sperren(); }
    const t = $('tisch'); t.classList.remove('eng'); t.classList.toggle('eng', t.scrollHeight > t.clientHeight || (!$('filter').hidden && innerHeight < 800)); }
  const mass = (a, b, c) => innerHeight < 600 ? c : innerHeight < 700 ? b : a;
  const summeText = (k, geteilt) => { const { t, weich } = S.summe(k); return istBlackjack(k) && !geteilt ? 'Blackjack' : (weich && t < 21 ? 'weiche ' : '') + t; };
  const handText = (k, geteilt) => { const { t, weich } = S.summe(k); return (!weich && t < 21 ? 'harte ' : '') + summeText(k, geteilt); };
  const AUS = { gewonnen: 'Gewonnen', verloren: 'Verloren', unentschieden: 'Unentschieden', ueberkauft: 'Überkauft', blackjack: 'Blackjack', aufgegeben: 'Aufgegeben' };

  // zug: im markierten Feld steht, was jetzt gilt, auch wenn die Tabelle mit zwei Karten anders wäre
  function zeileHTML(tab, zeile, spalte, regeln, zug) {
    const da = new Set(), z = '<div class="zeile">' + S.SPALTEN.map(c => { let x = zeichen(tab, zeile, c, regeln); if (c === spalte && tab !== 'paar' && (zug === 'H' || zug === 'S')) x = zug; da.add(x); return `<span class="c-${x === 'SUR' ? 'R' : x}${c === spalte ? ' da' : ''}"><small>${c}</small>${x}</span>`; }).join('') + '</div>';
    return z + `<p class="zeichen">${[...da].map(x => `<b>${x}</b> ${WORT[x]}`).join(' &nbsp; ')}</p>`;
  }
  function zeichen(tab, zeile, c, regeln) {
    if (S.TABELLEN[tab][zeile][S.SPALTEN.indexOf(c)] === 'R') return regeln.aufgeben ? 'SUR' : 'N';
    if (tab === 'hart' && regeln.aufgeben && S.AUFGEBEN[zeile] && S.AUFGEBEN[zeile].includes(c)) return 'SUR';
    const x = S.TABELLEN[tab][zeile][S.SPALTEN.indexOf(c)];
    return x === 'V' ? (regeln.das ? 'Y' : 'N') : x;
  }
  // Welche Zeile erklärt diesen Entscheid? Paare, die man nicht teilt, stehen in der Paartabelle; 5,5 spielt man wie 10.
  function lehrzeile(e, karten, opt) {
    if (S.istPaar(karten) && opt.P) { const r = S.rang(karten[0]); if (r !== '5') return ['paar', r + ',' + r]; }
    return [e.tab, e.zeile];
  }
  function lehre(e, karten, opt, regeln, mitZeile) {
    const [t, z] = lehrzeile(e, karten, opt);
    return `<p>${E.merksatz(t, z, regeln)}</p><p>${E.grund(e, karten, opt, regeln)}</p>` + (mitZeile && z ? zeileHTML(t, z, e.spalte, regeln, e.zug) : '');
  }
  const ZUEGE = ['H', 'S', 'D', 'P', 'R'];
  function zugKnoepfe(opt, gesperrt, regeln) {
    return ZUEGE.filter(z => z !== 'R' || regeln.aufgeben).map(z => `<button data-zug="${z}" class="${z === 'H' || z === 'S' || !regeln.aufgeben ? 'halb' : ''}"${opt[z] && !gesperrt ? '' : ' disabled'}>${E.NAME[z]}</button>`).join('');
  }
  const einKnopf = (akt, t) => `<button class="ganz leise" data-akt="${akt}">${t}</button>`;

  // --- Spielen
  const spiel = new Spiel(D.regeln, window.testZufall);
  let tafel = '', letzte = '', knopf = null, offenBis = 1, laeuft = false, offenerFehler = null, tippGenutzt = false, vorher = null;
  const WEICH = '<p>Weich heisst: Ein Ass zählt 11. Sonst ist die Hand hart.</p>';
  const START = '<strong>Was würdest du tun?</strong><p>Wähl einen Zug. Danach siehst du, ob er stimmt und warum.</p>' + WEICH;

  function malSpielen() {
    if (tab !== 'spielen') return; // beide Reiter teilen sich den Tisch
    const g = spiel, ende = g.phase === 'ende', zeigen = ende && !laeuft, n = g.haende.length, breit = Math.min(innerWidth, 520) - 24;
    const dk = g.dealer.slice(0, offenBis);
    $('dealer').innerHTML = kartenHTML(dk, mass(66, 56, 42), breit - 140);
    $('kasse').innerHTML = `<p>Chips<b>${fr(zeigen ? D.abend.chips : g.frei)}</b></p><p>Einsatz<b>${fr(zeigen ? D.abend.einsatz : g.haende.reduce((s, h) => s + h.einsatz, g.bonus))}</b></p>`;
    $('dealerText').textContent = 'Dealer ' + (dk.length < 2 ? S.rang(g.dealer[0]).replace('A', 'Ass') : summeText(dk));
    const w = n === 1 ? mass(84, 68, 52) : n === 2 ? mass(58, 58, 46) : mass(46, 33, 30);
    $('tisch').classList.toggle('viele', n > 2); $('haende').className = `n${n}${n > 1 ? ' mehr' : ''}`;
    $('haende').innerHTML = g.haende.map((h, i) => `<div class="hand${!ende && i === g.aktiv ? ' aktiv' : ''}">${kartenHTML(h.karten, w, n > 1 ? (breit - 12) / 2 - 20 : breit - 20)}<p>${zeigen && n > 1 ? S.summe(h.karten).t : handText(h.karten, h.ausTeilung) + (h.verdoppelt ? ', verdoppelt' : '')}${zeigen ? ` <b>${AUS[h.ausgang]} ${vz(h.gewinn)}</b>` : ''}</p></div>`).join('');
    const opt = g.phase === 'spieler' ? g.optionen() : {};
    setze('tafel', tafel);
    if (knopf) $('knoepfe').innerHTML = knopf;
    else if (g.phase === 'versicherung') $('knoepfe').innerHTML = `<button class="halb" data-vers="0"${laeuft ? ' disabled' : ''}>Nein</button><button class="halb" data-vers="1"${laeuft ? ' disabled' : ''}>Ja</button>`;
    else if (g.phase === 'bonus') $('knoepfe').innerHTML = `<div class="einsatz" role="group" aria-label="Bust Bonus kaufen"><span>Bust Bonus</span>` + S.EINSAETZE.map(e => `<button data-bonus="${e}" aria-label="Bust Bonus für ${e} kaufen"${e > g.frei ? ' disabled' : ''}>${e}</button>`).join('') + '</div>' + einKnopf('ohneBonus', 'Ohne Bust Bonus weiter');
    else if (zeigen) $('knoepfe').innerHTML = D.abend.chips < 5 ? budgetKnoepfe() : einsatzReihe() + einKnopf('neu', 'Nächste Runde');
    else $('knoepfe').innerHTML = zugKnoepfe(opt, laeuft || ende, g.regeln);
    einpassen();
  }
  const budgetKnoepfe = () => [100, 150, 200].map(b => `<button data-budget="${b}" aria-label="Neuer Abend mit ${b} Chips">${b}</button>`).join('');
  function einsatzReihe() {
    const c = D.abend.chips, plan = S.einsatzPlan(c);
    return `<div class="einsatz" role="group" aria-label="Einsatz der nächsten Runde"><span${D.abend.einsatz > plan ? ' class="zuviel"' : ''}>Plan: ${plan}</span>` + S.EINSAETZE.map(e => `<button data-einsatz="${e}" aria-pressed="${e === D.abend.einsatz}"${e > c ? ' disabled' : ''}>${e}</button>`).join('') + '</div>';
  }
  function rueckmeldung(ok, titel, koerper, zeile = '') {
    const c = ok ? 'gut' : 'schlecht';
    tafel = `<strong class="${c}">${titel}</strong>${koerper}${zeile}`; letzte = `<p class="${c}">${titel}</p>${koerper}`;
  }
  const mitTipp = s => s.replace(/^(<strong.*?<\/strong>)/, '<div class="titel">$1<button class="tipp" data-akt="tipp">Tipp</button></div>');

  // Laufende Hand speichern. Wer den Tipp oder die Lösung schon gesehen hat, bekommt den Zug nach dem Neustart nicht gezählt.
  const handSichern = () => { D.hand = spiel.phase === 'ende' ? null : { ...spiel.stand(), tipp: tippGenutzt || !!offenerFehler }; sichern(); };
  function fortsetzen() {
    const s = D.hand; if (!s) return false;
    const { tipp, ...rest } = s; let ok = false; try { ok = spiel.laden(rest); } catch { }
    if (!ok) { D.hand = null; return false; }
    tippGenutzt = !!tipp;
    if (spiel.phase === 'versicherung' && tipp) versFalsch();
    else if (spiel.phase === 'bonus') { letzte = ''; tafel = bonusTafel(); }
    else tafel = spiel.phase === 'versicherung' ? versFrage('') : mitTipp('<strong>Dein Zug</strong><p>Du spielst die angefangene Hand weiter.</p>');
    return true;
  }
  const kurzLetzte = () => spiel.haende.length > 2 ? letzte.split('</p>').slice(0, 2).join('</p>') + '</p>' : letzte; // bei vielen Händen fehlt der Platz für die Begründung
  const bonusTafel = () => `<strong>Bust Bonus kaufen?</strong>${kurzLetzte()}<p>Zahlt 2:1, wenn sich der Dealer überkauft.</p>`;
  function danach() { // nach jedem Schritt: Ergebnis, Bust Bonus oder weiterspielen
    if (spiel.phase === 'ende') return abschluss();
    handSichern(); tafel = spiel.phase === 'bonus' ? bonusTafel() : mitTipp(tafel); malSpielen();
  }
  const versFrage = h => `<strong>${istBlackjack(spiel.haende[0].karten) ? 'Blackjack. Sichere Auszahlung 1 zu 1 nehmen?' : 'Versicherung nehmen?'}</strong><p>Der Dealer zeigt ein Ass.</p>${h}`;

  async function neueRunde() {
    if (neuLaden) return location.reload();
    const ab = D.abend, hinweis = E.einsatzHinweis(ab.einsatz, ab.chips, vorher);
    if (ab.runden) { D.einsatzPlan[1]++; if (!hinweis) D.einsatzPlan[0]++; } // die erste Runde des Abends hat die App gesetzt
    spiel.regeln = { ...D.regeln }; spiel.einsatz = ab.einsatz; spiel.chips = ab.chips; spiel.bonusFrage = D.bonus; spiel.start(); offenBis = 1; offenerFehler = null; knopf = null; tippGenutzt = false; letzte = '';
    if (spiel.phase === 'versicherung') tafel = versFrage(hinweis);
    else tafel = mitTipp(hinweis ? '<strong>Dein Zug</strong>' + hinweis : D.runden > 4 ? '<strong>Dein Zug</strong>' : START);
    if (spiel.phase === 'ende') { tafel = ''; return abschluss(); }
    if (spiel.phase === 'bonus') tafel = bonusTafel();
    handSichern(); malSpielen();
  }
  async function abschluss() { // Dealerkarten einzeln aufdecken, dann Ergebnis
    const e = spiel.ergebnis, ab = D.abend; D.hand = null; D.runden++; ab.runden++; ab.chips += e.total; vorher = { einsatz: ab.einsatz, gewinn: e.total - e.bonus };
    if (ab.einsatz > ab.chips) ab.einsatz = Math.max(5, Math.floor(ab.chips / 5) * 5); sichern();
    laeuft = true; knopf = null; malSpielen(); await warte(450);
    const ziehen = spiel.dealer.length;
    for (offenBis = 2; ; offenBis++) { malSpielen(); if (offenBis >= ziehen) break; await warte(550); }
    await warte(250); laeuft = false;
    const kopf = e.total > 0 ? `Gewonnen ${vz(e.total)}` : e.total < 0 ? `Verloren ${vz(e.total)}` : 'Unentschieden';
    const bonus = !spiel.bonus ? '' : e.dealerBJ ? 'zurück' : vz(e.bonus);
    const zusatz = e.dealerBJ ? '<p>Der Dealer hat Blackjack.</p>' : e.drilling ? `<p>Drei Siebner: ${e.drilling} extra.</p>` : '';
    tafel = `<strong>${kopf}</strong>` + (ab.chips < 5 ? `${letzte}<p><b>Dein Budget ist aufgebraucht.</b> Im Casino hörst du jetzt auf und kaufst nicht nach.</p><p>Neuer Abend mit:</p>` : `${zusatz}${kurzLetzte()}${E.bust(S.rang(spiel.dealer[0]), bonus)}`);
    malSpielen();
  }
  function ausfuehren(z) {
    spiel.zug(z); knopf = null; offenerFehler = null; tippGenutzt = false;
    danach();
  }
  function spielZug(z) {
    if (laeuft || offenerFehler || spiel.phase !== 'spieler' || !spiel.optionen()[z]) return;
    const e = spiel.richtig(), opt = spiel.optionen(), k = spiel.h.karten, ok = e.zug === z;
    // Nur zählen, wenn der Zug dem Tabellenfeld der Starthand entspricht und ohne Tipp gewählt wurde
    if (!tippGenutzt) merken(k.length === 2 && !opt.knapp && !spiel.h.ausTeilung && spiel.regeln.das === D.regeln.das && spiel.regeln.aufgeben === D.regeln.aufgeben ? S.feld(k, spiel.dealer[0]) : null, ok);
    if (ok) { rueckmeldung(true, `Richtig: ${E.NAME[z]}`, lehre(e, k, opt, spiel.regeln)); return ausfuehren(z); }
    offenerFehler = e.zug; handSichern();
    rueckmeldung(false, `Falsch. Richtig: ${E.NAME[e.zug]}`, lehre(e, k, opt, spiel.regeln), zeileHTML(...lehrzeile(e, k, opt), e.spalte, spiel.regeln, e.zug));
    knopf = einKnopf('korrigieren', `Weiter mit ${E.NAME[e.zug]}`); malSpielen();
  }
  const VERS = '<p>Nur rund 31 % der Karten zählen 10. Lohnen würde es sich erst ab einem Drittel.</p>';
  function versFalsch() { rueckmeldung(false, 'Falsch. Nie versichern', VERS); knopf = einKnopf('ohneVers', 'Weiter ohne Versicherung'); }
  function versicherung(ja) {
    if (laeuft || spiel.phase !== 'versicherung') return;
    if (!tippGenutzt) merken(null, !ja);
    if (ja) { tippGenutzt = true; handSichern(); versFalsch(); return malSpielen(); }
    rueckmeldung(true, 'Richtig: nie versichern', VERS); nachVers();
  }
  function nachVers() { knopf = null; tippGenutzt = false; spiel.versichern(false); danach(); }

  // --- Üben: Felder der Tabelle, Unbekanntes und Falsches häufiger
  const FILTER = { alles: 'Alles', hart: 'Hart', weich: 'Weich', paar: 'Paare' };
  let uebung = null, uTafel = '', uFertig = false, uTimer = 0;
  const zufall = a => a[Math.floor(Math.random() * a.length)];
  const ZEHN = ['10', 'J', 'Q', 'K'];
  const karte = r => ({ r: r === '10' ? zufall(ZEHN) : r, s: Math.floor(Math.random() * 4) });
  function beispiel(tab, zeile) {
    if (tab !== 'hart') return zeile.split(',').map(karte);
    const t = zeile === '8' ? zufall([5, 6, 7, 8]) : zeile === '17' ? zufall([17, 17, 18, 19]) : +zeile, p = [];
    for (let a = 2; a <= 10; a++) { const b = t - a; if (b >= 2 && b <= 10 && a !== b) p.push([String(a), String(b)]); }
    return zufall(p).map(karte);
  }
  function gewicht(f) {
    const k = f.join('|'), s = D.stat[k], leicht = f[1] === '10,10' || f[1] === 'A,9' || f[1] === '17' || f[1] === '8';
    if (uebung && uebung.f.join('|') === k || D.schlange.some(q => q[0] === k)) return 1e-6;
    return (!s ? 3 : s[2] === 0 ? 9 : s[2] === 1 ? 4 : s[2] === 2 ? 1.5 : .6) * (leicht && s ? .35 : 1);
  }
  function neueUebung() {
    clearTimeout(uTimer);
    const pool = FELDER.filter(f => D.filter === 'alles' || f[0] === D.filter), g = pool.map(gewicht);
    let x = Math.random() * g.reduce((a, b) => a + b, 0), i = 0; while (i < pool.length - 1 && (x -= g[i]) >= 0) i++;
    // Höchstens jede zweite Hand ist eine Wiederholung, damit auch Neues drankommt
    D.nr++; const wieder = uebung && uebung.wieder ? null : D.schlange.filter(q => q[1] <= D.nr && (!uebung || uebung.f.join('|') !== q[0]) && pool.some(p => p.join('|') === q[0])).sort((a, b) => a[1] - b[1])[0];
    const f = wieder ? wieder[0].split('|') : pool[i], k = beispiel(f[0], f[1]);
    uebung = { f, k, d: karte(f[2]), regeln: { ...D.regeln }, wieder: !!wieder }; uFertig = false;
    const da = pool.filter(q => sitzt(q.join('|'))).length;
    uTafel = `<strong>Was ist richtig?</strong><p>${da} von ${pool.length} Feldern sitzen. Ein Feld sitzt, wenn du es zweimal in Folge richtig spielst.</p>${D.nr <= 20 ? WEICH : ''}`;
    malUeben();
  }
  const uOpt = u => ({ H: true, S: true, D: true, P: S.istPaar(u.k), R: u.regeln.aufgeben && u.f[2] !== 'A' });
  function malUeben() {
    const u = uebung, breit = Math.min(innerWidth, 520) - 24;
    $('filter').innerHTML = Object.entries(FILTER).map(([k, t]) => `<button data-filter="${k}" aria-pressed="${D.filter === k}">${t}</button>`).join('');
    $('dealer').innerHTML = kartenHTML([u.d], mass(66, 56, 42), breit); $('dealerText').innerHTML = `Dealer ${S.rang(u.d).replace('A', 'Ass')}` + (uFertig ? E.bustKurz(u.f[2]) : '');
    $('tisch').classList.remove('viele'); $('haende').className = 'n1'; $('haende').innerHTML = `<div class="hand">${kartenHTML(u.k, mass(84, 68, 52), breit)}<p>${handText(u.k)}</p></div>`;
    setze('tafel', uTafel); $('knoepfe').innerHTML = uFertig ? einKnopf('weiter', 'Nächste Hand') : zugKnoepfe(uOpt(u), false, u.regeln);
    einpassen();
  }
  function uebZug(z) {
    const u = uebung, opt = uOpt(u); if (uFertig || !opt[z]) return;
    const e = S.richtig(u.k, u.d, opt, u.regeln.das), ok = e.zug === z; merken(u.f, ok); uFertig = true;
    uTafel = `<strong class="${ok ? 'gut' : 'schlecht'}">${ok ? 'Richtig: ' : 'Falsch. Richtig: '}${E.NAME[e.zug]}</strong>${lehre(e, u.k, opt, u.regeln, !ok)}`;
    malUeben();
  }

  // --- Tabelle
  const TAB = { hart: 'Hart', weich: 'Weich', paar: 'Paare' }; let tTab = 'hart', tFeld = null;
  function malTabelle() {
    loeschen = 0;
    $('tabFilter').innerHTML = Object.entries(TAB).map(([k, t]) => `<button data-ttab="${k}" aria-pressed="${tTab === k}">${t}</button>`).join('');
    const zeilen = Object.keys(S.TABELLEN[tTab]).sort((a, b) => ordnung(b) - ordnung(a));
    $('raster').innerHTML = '<p class="achse">Offene Karte des Dealers</p><div class="raster"><span class="kopf"></span>' + S.SPALTEN.map(c => `<span class="kopf">${c}</span>`).join('') +
      zeilen.map(z => `<span>${z === '17' && tTab === 'hart' ? '17+' : z === '8' && tTab === 'hart' ? '8−' : z}</span>` + S.SPALTEN.map(c => { const x = zeichen(tTab, z, c, D.regeln), k = [tTab, z, c].join('|'); return `<button class="c-${x === 'SUR' ? 'R' : x}${schwach(k) ? ' schwach' : ''}${tFeld === k ? ' da' : ''}" data-feld="${k}" aria-pressed="${tFeld === k}" aria-label="${z} gegen ${c}: ${WORT[x]}${schwach(k) ? ', zuletzt falsch' : ''}">${x}</button>`; }).join('')).join('') + '</div>';
    if (tFeld) {
      const [t, z, c] = tFeld.split('|'), karten = t === 'hart' ? z === '17' ? [{ r: '10' }, { r: '7' }] : z === '8' ? [{ r: '5' }, { r: '3' }] : z === '11' ? [{ r: '9' }, { r: '2' }] : z === '10' ? [{ r: '8' }, { r: '2' }] : z === '9' ? [{ r: '7' }, { r: '2' }] : [{ r: '10' }, { r: String(z - 10) }] : z.split(',').map(r => ({ r }));
      const opt = { D: true, P: t === 'paar', R: D.regeln.aufgeben && c !== 'A' }, e = S.richtig(karten, { r: c }, opt, D.regeln.das);
      $('feldInfo').innerHTML = `<strong>${E.NAME[e.zug]}</strong>${lehre(e, karten, opt, D.regeln)}`;
    } else $('feldInfo').innerHTML = '<p>Tipp auf ein Feld, um den Grund zu sehen.</p>';
    $('rDas').checked = D.regeln.das; $('rAuf').checked = D.regeln.aufgeben;
    const da = FELDER.filter(f => sitzt(f.join('|'))).length;
    $('stand').innerHTML = `<p>${da} von ${FELDER.length} Feldern sitzen.</p><p>${D.zuege ? `${Math.round(D.richtig / D.zuege * 100)} % von ${D.zuege} Zügen richtig.` : 'Noch keine Züge.'}</p><p>${D.runden} Runden gespielt.${D.einsatzPlan[1] ? ` Einsatz in ${Math.round(D.einsatzPlan[0] / D.einsatzPlan[1] * 100)} % nach Plan.` : ''}</p><button class="tipp" data-akt="loeschen">Stand löschen</button>`;
  }
  // --- Einsatz
  let frage = null; // neuer Abend mitten im Abend: erst beim zweiten Tippen
  function malEinsatz() {
    const ab = D.abend;
    $('abend').innerHTML = `<strong>Einsatz jetzt: ${S.einsatzPlan(ab.chips)}</strong><p>1 Chip steht für CHF 1. Du hast ${fr(ab.chips)} von ${ab.start} Chips nach ${ab.runden} ${ab.runden === 1 ? 'Runde' : 'Runden'}.</p><p role="status">${frage ? `<b>Nochmals ${frage.b} tippen:</b> Dann endet dieser Abend, auch die laufende Hand.` : 'Neuen Abend beginnen mit:'}</p><div class="knoepfe">${budgetKnoepfe()}</div>`;
    $('rBonus').checked = D.bonus;
    $('bust').innerHTML = S.SPALTEN.map(c => `<div><span>${c}</span><b>${E.BUST[c]} %</b><span>${E.BUST[c] * 3 > 100 ? 'ja' : 'nein'}</span></div>`).join('');
  }
  const ordnung = z => { const r = z.split(',').pop(); return r === 'A' ? 99 : +r; };

  // --- Steuerung
  function zeig(t) {
    tab = t; document.querySelectorAll('nav button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    $('tisch').hidden = t === 'tabelle' || t === 'einsatz'; $('tabelle').hidden = t !== 'tabelle'; $('einsatz').hidden = t !== 'einsatz'; $('kasse').hidden = t !== 'spielen'; $('filter').hidden = t !== 'ueben';
    if (t === 'spielen') malSpielen(); else if (t === 'ueben') uebung ? malUeben() : neueUebung(); else if (t === 'tabelle') malTabelle(); else malEinsatz();
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || b.disabled) return;
    const fokus = document.activeElement === b; klick(b);
    if (fokus && !b.isConnected) { // nach dem Neuzeichnen bleibt der Tastaturfokus am gleichen Ort
      const [n, w] = Object.entries(b.dataset)[0], neu = [...document.querySelectorAll(`[data-${n}]`)].find(x => x.dataset[n] === w && !x.disabled && x.offsetParent);
      if (neu) neu.focus({ preventScroll: true }); else { fokusWunsch = true; fokusHolen(); }
    }
  });
  function klick(b) {
    const d = b.dataset;
    if (b.parentNode === $('knoepfe')) { if (Date.now() < sperreBis) return; sperren(); }
    if (d.akt !== 'loeschen') loeschen = 0;
    if (!d.budget) frage = null;
    if (d.tab) zeig(d.tab);
    else if (d.zug) tab === 'ueben' ? uebZug(d.zug) : spielZug(d.zug);
    else if (d.bonus || d.akt === 'ohneBonus') { if (!laeuft && spiel.bonusSetzen(+d.bonus || 0)) danach(); }
    else if (d.vers) versicherung(d.vers === '1');
    else if (d.filter) { D.filter = d.filter; sichern(); uebung = null; neueUebung(); }
    else if (d.ttab) { tTab = d.ttab; tFeld = null; malTabelle(); }
    else if (d.feld) { tFeld = d.feld; malTabelle(); $('feldInfo').scrollIntoView({ block: 'nearest' }); }
    else if (d.einsatz) { D.abend.einsatz = +d.einsatz; sichern(); malSpielen(); }
    else if (d.budget) { if (laeuft) return;
      const h = D.hand, angefangen = D.abend.runden || h && (h.tipp || h.phase === 'bonus' || h.haende.length > 1 || h.haende[0].karten.length > 2); // eine unberührte erste Hand darf ohne Rückfrage weg
      if (tab === 'einsatz' && angefangen && D.abend.chips >= 5 && (!frage || frage.b !== d.budget || Date.now() - frage.seit < SPERRE)) { if (!frage || frage.b !== d.budget) frage = { b: d.budget, seit: Date.now() }; return malEinsatz(); }
      frage = null; D.abend = neuerAbend(+d.budget); vorher = null; sichern(); neueRunde(); zeig('spielen'); }
    else if (d.akt === 'neu' && !laeuft) neueRunde();
    else if (d.akt === 'weiter') neueUebung();
    else if (d.akt === 'korrigieren') ausfuehren(offenerFehler);
    else if (d.akt === 'ohneVers') nachVers();
    else if (d.akt === 'tipp' && !laeuft && spiel.phase === 'spieler') { tippGenutzt = true; handSichern(); const e = spiel.richtig(), o = spiel.optionen(), k = spiel.h.karten; const [t, z] = lehrzeile(e, k, o); tafel = `<strong>Tipp: ${E.NAME[e.zug]}</strong><p>${E.merksatz(t, z, spiel.regeln)}</p>${z ? zeileHTML(t, z, e.spalte, spiel.regeln, e.zug) : ''}`; malSpielen(); }
    else if (d.akt === 'loeschen') { if (!loeschen) { loeschen = Date.now(); b.textContent = 'Wirklich löschen'; } else if (Date.now() - loeschen > 600) { D = { ...LEER, stat: {}, regeln: D.regeln, filter: D.filter, tisch: D.tisch, schlange: [], einsatzPlan: [0, 0], abend: D.abend, hand: D.hand, bonus: D.bonus }; sichern(); malTabelle(); } }
  }
  // Ändert eine Tischregel die richtige Antwort, gilt das Feld wieder als ungelernt
  const neuLernen = f => f.forEach(k => delete D.stat[k]);
  const DAS_FELDER = FELDER.filter(([t, z, c]) => t === 'paar' && S.PAARE[z][S.SPALTEN.indexOf(c)] === 'V').map(f => f.join('|'));
  const AUF_FELDER = Object.entries(S.AUFGEBEN).flatMap(([z, l]) => l.map(c => `hart|${z}|${c}`)).concat('paar|8,8|10');
  if (D.tisch !== 'winterthur') { // Umstellung von der US-Tabelle: geänderte Felder neu lernen
    neuLernen(['hart|11|10', 'hart|11|A', 'hart|14|10', 'hart|16|A', 'weich|A,8|6', 'weich|A,7|2', 'paar|8,8|10', 'paar|8,8|A', 'paar|A,A|A']); D.tisch = 'winterthur'; sichern();
  }
  $('rDas').onchange = e => { D.regeln.das = e.target.checked; neuLernen(DAS_FELDER); uebung = null; sichern(); malTabelle(); };
  $('rAuf').onchange = e => { D.regeln.aufgeben = e.target.checked; neuLernen(AUF_FELDER); uebung = null; sichern(); malTabelle(); };
  $('rBonus').onchange = e => { D.bonus = spiel.bonusFrage = e.target.checked; handSichern(); };
  addEventListener('resize', () => zeig(tab));

  if (!fortsetzen()) neueRunde(); zeig('spielen');

  // Offline: neue Fassung wird im Hintergrund geladen und übernommen, sobald die App in den Hintergrund geht
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') {
    const hatte = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r => {
      document.addEventListener('visibilitychange', () => { if (document.hidden) { if (r.waiting) r.waiting.postMessage('neu'); } else r.update().catch(() => { }); });
    }).catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hatte) return; if (spiel.phase === 'ende' && !laeuft) location.reload(); else neuLaden = true; }); // laufende Hand nie abbrechen
  }
})();
