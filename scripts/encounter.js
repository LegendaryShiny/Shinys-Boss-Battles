import { wait, REVEAL_TIMING as T } from "./constants.js";
import { getState, setState, replaceState, getBossToken, getConfig, tokenCenter } from "./state.js";
import { broadcast } from "./socket.js";
import { playSound, playEffectAt } from "./effects.js";

/*
 * Ablauf-Logik – läuft nur beim GM.
 */

export async function pickBoss(tokenDoc) {
  await replaceState({ sceneId: tokenDoc.parent.id, tokenId: tokenDoc.id, running: false, visible: false, triggered: [] });
}

export async function clearBoss() {
  await replaceState({});
}

/** Streifen + Sound → Karte dunkel → Sprung zum Boss → Effekt, Token taucht auf → Karte hell → Leiste. */
export async function startReveal() {
  const tokenDoc = getBossToken();
  if (!game.user.isGM || !tokenDoc) return;
  if (canvas.scene?.id !== tokenDoc.parent.id) {
    return ui.notifications.warn("Wechsle zuerst auf die Szene, in der der Boss steht.");
  }

  const cfg = getConfig(tokenDoc);
  const c = tokenCenter(tokenDoc);
  const fx = cfg.effects.find((e) => e.id === cfg.arrivalEffect);
  const radius = ((c.size * (fx?.scale ?? 2)) / 2) * 1.2;

  await setState({ running: true, visible: false, triggered: [] });
  if (!tokenDoc.hidden) await tokenDoc.update({ hidden: true });

  broadcast({
    type: "reveal",
    sceneId: tokenDoc.parent.id,
    x: c.x,
    y: c.y,
    radius,
    name: cfg.displayName,
    epithet: cfg.epithet,
    image: cfg.displayImage,
    color: cfg.color
  });
  playSound(cfg.stripSound);

  await wait(T.spot);
  if (fx) playEffectAt(fx.file, c, c.size * fx.scale);

  await wait(T.unhide - T.spot);
  await tokenDoc.update({ hidden: false });

  await wait(T.end - T.unhide);
  await setState({ visible: true });
}

/** Kampf sofort starten, ohne Intro (Boss steht schon auf der Karte). */
export async function startWithoutIntro() {
  if (!getBossToken()) return;
  await setState({ running: true, visible: true, triggered: [] });
}

export async function toggleBar() {
  const s = getState();
  if (!s.running) return;
  await setState({ visible: !s.visible });
}

/** Kampf beenden – der Boss bleibt ausgewählt, damit du neu starten kannst. */
export async function endEncounter() {
  await setState({ running: false, visible: false, triggered: [] });
}

/** Eine Phase manuell auslösen: gewählte Effekte am Boss, optional Streifen + Sound. */
export async function triggerPhase(phaseId) {
  const tokenDoc = getBossToken();
  if (!tokenDoc) return;
  const cfg = getConfig(tokenDoc);
  const phase = cfg.phases.find((p) => p.id === phaseId);
  if (!phase) return;

  if (phase.banner) {
    broadcast({ type: "phase", title: phase.name, subtitle: cfg.displayName, image: cfg.displayImage, color: cfg.color });
    playSound(phase.sound);
  }

  const c = tokenCenter(tokenDoc);
  for (const id of phase.effects) {
    const fx = cfg.effects.find((e) => e.id === id);
    if (fx) playEffectAt(fx.file, c, c.size * fx.scale);
  }

  const triggered = new Set(getState().triggered ?? []);
  triggered.add(phase.id);
  await setState({ triggered: [...triggered] });
}
