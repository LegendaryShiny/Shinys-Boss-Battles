/**
 * Spielt einen Sound bei allen ab. Wird nur auf dem GM-Client aufgerufen:
 * AudioHelper schickt den Sound mit broadcast=true selbst an alle Spieler.
 */
export function playSound(src, { volume = 0.8 } = {}) {
  if (!src) return;
  const Audio = foundry.audio?.AudioHelper ?? globalThis.AudioHelper;
  Audio.play({ src, volume, autoplay: true, loop: false }, true);
}
