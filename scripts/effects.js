/*
 * Sound und Sequencer-Effekte. Wird nur auf dem GM-Client aufgerufen:
 * AudioHelper (mit broadcast=true) und Sequencer schicken alles selbst an alle Spieler.
 */

export function playSound(src, { volume = 0.8 } = {}) {
  if (!src) return;
  const Audio = foundry.audio?.AudioHelper ?? globalThis.AudioHelper;
  Audio.play({ src, volume, autoplay: true, loop: false }, true);
}

export function sequencerReady() {
  return !!game.modules.get("sequencer")?.active && typeof globalThis.Sequence !== "undefined";
}

/**
 * Spielt einen Effekt an einer Position ab.
 * file: Sequencer-Datenbankpfad (z. B. "jb2a.explosion.01.orange") oder ein Dateipfad (.webm).
 */
export function playEffectAt(file, center, sizePx) {
  if (!file) return;
  if (!sequencerReady()) {
    ui.notifications.warn("Shiny's Boss Encounters: Für Effekte wird das Modul Sequencer benötigt.");
    return;
  }
  if (!file.includes("/") && !Sequencer.Database.entryExists(file)) {
    ui.notifications.warn(`Effekt nicht gefunden: ${file} – Pfad im Sequencer Database Viewer prüfen.`);
    return;
  }
  try {
    new Sequence()
      .effect()
        .file(file)
        .atLocation({ x: center.x, y: center.y })
        .size(sizePx)
      .play();
  } catch (err) {
    console.error("Shiny's Boss Encounters | Effekt fehlgeschlagen", err);
  }
}
