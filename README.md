# Shiny's Boss Encounters

Ein Foundry-VTT-Modul für Bosskämpfe: Reveal-Streifen mit Bild, Name und Beiname, wenn Bosse auftreten, und Boss-HP-Leisten für alle Spieler – auch für mehrere Bosse gleichzeitig.

**Kompatibilität:** Foundry VTT v13–v14 · getestet mit dnd5e (andere Systeme funktionieren, wenn die HP unter `system.attributes.hp`, `system.hp` oder `system.health` liegen). Keine weiteren Module nötig.

## Funktionen

- **Bosskampf-Fenster** über den Drachen-Button in der Token-Werkzeugleiste (nur GM): Bosse auf der Karte zur Liste hinzufügen, anhaken und gemeinsam starten (mit oder ohne Reveal). Weitere Bosse können später dazukommen. Pro Boss: Einstellungen, Leiste für alle ein-/ausblenden, Kampf beenden.
- **Reveal-Streifen** mit Bild, Name, optionalem Beinamen und Sound. Bei mehreren Bossen erscheinen die Streifen nacheinander untereinander und bleiben stehen, danach erscheinen die Leisten.
- **Bild** pro Boss wählbar: Token-Bild, Actor-Bild oder eigenes Bild.
- **HP-Leisten:** Token-Bild links, Name mit dunkler Kontur (auch auf hellen Karten lesbar). Prozent, genaue HP und Farbe nach HP (Grün → Gelb → Rot) sind global einstellbar und pro Boss überschreibbar. Die Leisten sitzen im freien Bereich zwischen Werkzeugleiste und Sidebar und werden bei wenig Platz kompakter. Position (oben/unten) und Randabstand legt der GM für alle fest. Jeder Spieler kann jede Leiste für sich einklappen.

## Installation

Manifest-URL:

```
https://raw.githubusercontent.com/LegendaryShiny/Shinys-Boss-Battles/refs/heads/main/module.json
```
