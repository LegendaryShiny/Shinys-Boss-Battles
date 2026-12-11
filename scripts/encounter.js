import { wait, STRIP_DURATION } from "./constants.js";
import { getState, setState, replaceState, getBossToken, getConfig } from "./state.js";
import { broadcast } from "./socket.js";
import { playSound } from "./sound.js";

/*
 * Ablauf-Logik – läuft nur beim GM.
 */

export async function pickBoss(tokenDoc) {
  await replaceState({ sceneId: tokenDoc.parent.id, tokenId: tokenDoc.id, running: false, visible: false });
}

export async function clearBoss() {
  await replaceState({});
}

/** Streifen + Sound bei allen → danach erscheint die Leiste. */
export async function startReveal() {
  const tokenDoc = getBossToken();
  if (!game.user.isGM || !tokenDoc) return;

  const cfg = getConfig(tokenDoc);
  await setState({ running: true, visible: false });

  broadcast({
    type: "reveal",
    title: cfg.displayName,
    subtitle: cfg.epithet,
    image: cfg.displayImage,
    color: cfg.color,
    duration: STRIP_DURATION
  });
  playSound(cfg.stripSound);

  await wait(STRIP_DURATION - 300);
  await setState({ visible: true });
}

/** Kampf sofort starten, ohne Streifen. */
export async function startWithoutIntro() {
  if (!getBossToken()) return;
  await setState({ running: true, visible: true });
}

export async function toggleBar() {
  const s = getState();
  if (!s.running) return;
  await setState({ visible: !s.visible });
}

/** Kampf beenden – der Boss bleibt ausgewählt, damit du neu starten kannst. */
export async function endEncounter() {
  await setState({ running: false, visible: false });
}
