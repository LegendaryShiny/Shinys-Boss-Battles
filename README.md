# Shiny's Boss Encounters

Ein Foundry-VTT-Modul für Bosskämpfe: Reveal-Streifen mit Bild, Name und Beiname, Kamerasprung zum Boss mit Auftrittseffekt, eine Boss-HP-Leiste für alle Spieler und Phasen, die der GM von Hand auslöst.

**Kompatibilität:** Foundry VTT v13–v14 · getestet mit dnd5e (andere Systeme funktionieren, wenn die HP unter `system.attributes.hp`, `system.hp` oder `system.health` liegen).

**Empfohlen:** [Sequencer](https://github.com/fantasycalendar/FoundryVTT-Sequencer) und [JB2A](https://github.com/Jules-Bens-Aa/JB2A_DnD5e) für die Effekte.

## Funktionen

- **Bosskampf-Fenster** über den Drachen-Button in der Token-Werkzeugleiste (nur GM): Boss auf der Karte wählen, Kampf mit oder ohne Reveal starten, Phasen auslösen, Leiste ein-/ausblenden, Kampf beenden.
- **Reveal:** Streifen mit Bild, Name, optionalem Beinamen und Sound → Karte wird dunkel → Kamera springt zum Boss → Lichtkegel und Auftrittseffekt, Token taucht auf → Karte wird wieder hell.
- **Bild** pro Boss wählbar: Token-Bild, Actor-Bild oder eigenes Bild.
- **Effekt-Bibliothek** pro Boss (JB2A-/Sequencer-Pfade oder eigene .webm-Dateien).
- **Phasen** werden manuell ausgelöst: gewählte Effekte am Boss, optional Streifen mit Phasenname und Sound, optional eine Markierung auf der HP-Leiste.
- **HP-Leiste:** standardmäßig nur der Balken. Prozent, genaue HP, Phasen-Markierungen und Farbe nach HP (Grün → Gelb → Rot) sind global einstellbar und pro Boss überschreibbar. Position und Randabstand stellt jede:r Spieler:in selbst ein.

## Installation

Ordner `shinys-boss-encounters` nach `Data/modules` kopieren, Foundry neu starten und das Modul in der Welt aktivieren.

## Lizenz

Noch offen.
