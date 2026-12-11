import { wait, STRIP_STAGGER, stripTotal } from "./constants.js";
import { updateBosses, getBossEntries, getConfig } from "./state.js";
import { broadcast } from "./socket.js";
import { playSound } from "./sound.js";

/*
 * Ablauf-Logik – läuft nur beim GM. Bosse werden über ihre Token-ID angesprochen.
 */

const is = (id) => (b) => b.tokenId === id;

export async function addBoss(tokenDoc) {
  await updateBosses((list) => list.some(is(tokenDoc.id))
    ? list
    : [...list, { sceneId: tokenDoc.parent.id, tokenId: tokenDoc.id, checked: true, running: false, visible: false }]);
}

/** Aus der Liste nehmen – nur wenn der Boss gerade nicht im Kampf ist. */
export async function removeBoss(id) {
  await updateBosses((list) => list.filter((b) => !is(id)(b) || b.running));
}

export async function setChecked(id, checked) {
  await updateBosses((list) => list.map((b) => (is(id)(b) ? { ...b, checked } : b)));
}

/**
 * Alle angehakten Bosse starten, die noch nicht im Kampf sind.
 * Mit Reveal: Streifen erscheinen nacheinander untereinander, danach die Leisten.
 */
export async function startChecked({ reveal }) {
  if (!game.user.isGM) return;
  const targets = getBossEntries().filter((b) => b.checked && !b.running);
  if (!targets.length) return ui.notifications.warn("Hake mindestens einen Boss an, der noch nicht im Kampf ist.");

  const ids = new Set(targets.map((b) => b.tokenId));
  await updateBosses((list) => list.map((b) => (ids.has(b.tokenId) ? { ...b, running: true, visible: !reveal } : b)));
  if (!reveal) return;

  const configs = targets.map((b) => getConfig(b.token));
  const duration = stripTotal(configs.length);
  broadcast({
    type: "reveal",
    duration,
    strips: configs.map((c) => ({ title: c.displayName, subtitle: c.epithet, image: c.displayImage, color: c.color }))
  });
  configs.forEach((c, i) => setTimeout(() => playSound(c.stripSound), i * STRIP_STAGGER));

  await wait(duration - 300);
  await updateBosses((list) => list.map((b) => (ids.has(b.tokenId) && b.running ? { ...b, visible: true } : b)));
}

export async function toggleBar(id) {
  await updateBosses((list) => list.map((b) => (is(id)(b) && b.running ? { ...b, visible: !b.visible } : b)));
}

/** Kampf für einen Boss beenden – er bleibt in der Liste, damit du neu starten kannst. */
export async function endBoss(id) {
  await updateBosses((list) => list.map((b) => (is(id)(b) ? { ...b, running: false, visible: false } : b)));
}

export async function endAll() {
  await updateBosses((list) => list.map((b) => ({ ...b, running: false, visible: false })));
}
