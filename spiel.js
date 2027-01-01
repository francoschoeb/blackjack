// Spielablauf wie im Swiss Casino Winterthur: Dealer nimmt zuerst nur eine Karte und steht bei jeder 17, Blackjack zahlt 3:2. Ohne Oberfläche.
(function (g) {
  const S = g.Strategie || require('./strategie.js');
  const RAENGE = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const DECKS = 6, EINSATZ = 10, MAX_HAENDE = 4;

  function neuerSchuh(zufall = Math.random) {
    const k = [];
    for (let d = 0; d < DECKS; d++) for (let s = 0; s < 4; s++) for (const r of RAENGE) k.push({ r, s });
    for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
    return k;
  }
  const istBJ = k => k.length === 2 && S.summe(k).t === 21;
  const hand = (karten, ausTeilung) => ({ karten, einsatz: EINSATZ, ausTeilung: !!ausTeilung, fertig: false, aufgegeben: false, verdoppelt: false });

  class Spiel {
    constructor(regeln, zufall) {
      this.regeln = Object.assign({ das: true, aufgeben: true }, regeln);
      this.zufall = zufall || Math.random; this.schuh = []; this.phase = 'ende'; this.haende = []; this.dealer = [];
    }
    zieh() { if (!this.schuh.length) this.schuh = neuerSchuh(this.zufall); return this.schuh.pop(); }
    start() {
      if (this.schuh.length < DECKS * 52 / 4) { this.schuh = neuerSchuh(this.zufall); this.gemischt = true; } else this.gemischt = false;
      const a = this.zieh(), o = this.zieh(), b = this.zieh();
      this.haende = [hand([a, b])]; this.dealer = [o]; this.aktiv = 0;
      this.versichert = false; this.ergebnis = null;
      if (o.r === 'A') this.phase = 'versicherung'; else this.pruefen();
    }
    versichern(ja) {
      if (this.phase !== 'versicherung') return;
      this.versichert = ja; this.pruefen();
    }
    pruefen() {
      if (istBJ(this.haende[0].karten)) { this.haende[0].fertig = true; return this.dealerZug(); }
      this.phase = 'spieler';
    }
    get h() { return this.haende[this.aktiv]; }
    optionen() {
      const h = this.h, zwei = h.karten.length === 2;
      return {
        H: true, S: true,
        D: zwei && (!h.ausTeilung || this.regeln.das),
        P: S.istPaar(h.karten) && this.haende.length < MAX_HAENDE,
        R: zwei && !h.ausTeilung && this.haende.length === 1 && this.regeln.aufgeben && this.dealer[0].r !== 'A',
      };
    }
    richtig() { return S.richtig(this.h.karten, this.dealer[0], this.optionen(), this.regeln.das); }
    zug(z) {
      if (this.phase !== 'spieler' || !this.optionen()[z]) return false;
      const h = this.h;
      if (z === 'H') { h.karten.push(this.zieh()); if (S.summe(h.karten).t >= 21) h.fertig = true; }
      else if (z === 'S') h.fertig = true;
      else if (z === 'D') { h.einsatz *= 2; h.verdoppelt = true; h.karten.push(this.zieh()); h.fertig = true; }
      else if (z === 'R') { h.aufgegeben = true; h.fertig = true; }
      else if (z === 'P') {
        const asse = h.karten[0].r === 'A';
        const n = [hand([h.karten[0], this.zieh()], true), hand([h.karten[1], this.zieh()], true)];
        for (const x of n) if (asse || S.summe(x.karten).t === 21) x.fertig = true; // geteilte Asse: je eine Karte
        this.haende.splice(this.aktiv, 1, ...n);
      }
      while (this.aktiv < this.haende.length && this.h.fertig) this.aktiv++;
      if (this.aktiv >= this.haende.length) this.dealerZug();
      return true;
    }
    dealerZug() {
      const bj = istBJ(this.haende[0].karten) && !this.haende[0].ausTeilung;
      if (bj) { if (S.wert(this.dealer[0]) >= 10) this.dealer.push(this.zieh()); } // nur noch offen, ob auch der Dealer Blackjack hat
      else if (this.haende.some(h => !h.aufgegeben && S.summe(h.karten).t <= 21)) while (S.summe(this.dealer).t < 17) this.dealer.push(this.zieh());
      this.abrechnen();
    }
    abrechnen() {
      const d = S.summe(this.dealer).t, dBJ = istBJ(this.dealer);
      let total = 0, drilling = 0;
      for (const h of this.haende) {
        const t = S.summe(h.karten).t, bj = istBJ(h.karten) && !h.ausTeilung;
        if (h.aufgegeben) [h.ausgang, h.gewinn] = ['aufgegeben', -h.einsatz / 2];
        else if (bj) [h.ausgang, h.gewinn] = dBJ ? ['unentschieden', 0] : ['blackjack', h.einsatz * 1.5];
        else if (t > 21) [h.ausgang, h.gewinn] = ['ueberkauft', -h.einsatz];
        else if (dBJ) [h.ausgang, h.gewinn] = ['verloren', -h.einsatz];
        else if (d > 21 || t > d) [h.ausgang, h.gewinn] = ['gewonnen', h.einsatz];
        else if (t === d) [h.ausgang, h.gewinn] = ['unentschieden', 0];
        else [h.ausgang, h.gewinn] = ['verloren', -h.einsatz];
        if (!h.ausTeilung && h.karten.length === 3 && h.karten.every(k => k.r === '7')) { drilling = EINSATZ; h.gewinn += EINSATZ; } // Prämie 1:1
        total += h.gewinn;
      }
      const vers = this.versichert ? (dBJ ? EINSATZ : -EINSATZ / 2) : 0;
      this.ergebnis = { total: total + vers, versicherung: vers, dealerBJ: dBJ, drilling };
      this.phase = 'ende';
    }
  }
  g.Spiel = Spiel; g.istBlackjack = istBJ; g.RAENGE = RAENGE;
  if (typeof module !== 'undefined') module.exports = { Spiel, istBJ, RAENGE, neuerSchuh };
})(typeof globalThis !== 'undefined' ? globalThis : this);
