# Blackjack lernen

Web-App fürs Handy: Blackjack spielen und dabei die Basisstrategie lernen. Jeder Zug wird geprüft und begründet.

**App:** https://francoschoeb.github.io/blackjack/ (Safari: Teilen, «Zum Home-Bildschirm»)

- **Spielen:** ganze Runden, Rückmeldung nach jedem Zug.
- **Üben:** einzelne Hände, Falsches kommt häufiger.
- Nach jeder Hand: wie oft sich der Dealer überkauft und ob sich der Bust Bonus lohnt.
- **Tabelle:** Strategie mit Grund je Feld, Tischregeln.

Regeln wie im Swiss Casino Winterthur: Dealer steht bei jeder 17 und nimmt die zweite Karte erst am Schluss, Verdoppeln nach Teilen, frühes Aufgeben ausser gegen Ass, Blackjack 3:2, drei Siebner zusätzlich 1:1. Angenommen: 6 Decks. Keine Verbindung zum Casino. Kein Echtgeld. Der Lernstand bleibt auf dem Gerät.

`strategie.js` Tabellen und Entscheid, `spiel.js` Ablauf, `erklaerung.js` Texte, `app.js` Oberfläche. Tests: `node tests/test.js`, `node tests/rechner.js` (rechnet die Strategie aus den Regeln), `node tests/simulation.js`. Nach Änderungen die Nummer in `sw.js` erhöhen.
