import { MODULE_ID, BAR_KEYS, barSettingKey, defaultConfig } from "./constants.js";

/*
 * Der Kampf-Zustand liegt in einer versteckten Welt-Einstellung:
 * { bosses: [ { sceneId, tokenId, checked, running, visible }, … ] }
 * Ändert der GM sie, feuert onChange bei ALLEN Clients – so bleiben die Leisten
 * überall synchron, ohne dass wir dafür einen Socket brauchen.
 */
export function getState() {
  const raw = foundry.utils.deepClone(game.settings.get(MODULE_ID, "state") ?? {});
  // Älteres Format (nur ein Boss) übernehmen
  if (!Array.isArray(raw.bosses)) {
    raw.bosses = raw.tokenId
      ? [{ sceneId: raw.sceneId, tokenId: raw.tokenId, checked: true, running: !!raw.running, visible: !!raw.visible }]
      : [];
  }
  return { bosses: raw.bosses };
}

/** Liest die Bossliste, lässt `fn` sie ändern und speichert das Ergebnis. */
export async function updateBosses(fn) {
  const next = fn(getState().bosses).filter((b) => tokenFor(b)); // gelöschte Tokens fliegen raus
  await game.settings.set(MODULE_ID, "state", { bosses: next });
  return next;
}

/** Das TokenDocument zu einem Listeneintrag (oder null). */
export function tokenFor(entry) {
  return game.scenes.get(entry.sceneId)?.tokens.get(entry.tokenId) ?? null;
}

/** Alle Bosse der Liste samt Token. */
export function getBossEntries() {
  return getState().bosses
    .map((b) => ({ ...b, token: tokenFor(b) }))
    .filter((b) => b.token);
}

/**
 * Die Konfiguration liegt am Basis-Actor, nicht am Token.
 * So teilen sich alle Tokens desselben Bosses eine Einstellung – auch unverknüpfte.
 */
export function configActor(tokenDoc) {
  return tokenDoc?.baseActor ?? tokenDoc?.actor ?? null;
}

export function getConfig(tokenDoc) {
  const actor = configActor(tokenDoc);
  const saved = foundry.utils.deepClone(actor?.getFlag(MODULE_ID, "config") ?? {});
  const cfg = foundry.utils.mergeObject(defaultConfig(), saved, { inplace: false });
  cfg.displayName = cfg.name || tokenDoc?.name || actor?.name || "???";
  cfg.displayImage = imageFor(cfg, tokenDoc, actor);
  return cfg;
}

function imageFor(cfg, tokenDoc, actor) {
  const tokenImg = tokenDoc?.texture?.src ?? "";
  if (cfg.imageSource === "actor") return actor?.img || tokenImg;
  if (cfg.imageSource === "custom") return cfg.customImage || tokenImg;
  return tokenImg;
}

/** Endgültige Leisten-Optionen: Boss-Einstellung, sonst globaler Standard. */
export function barOptions(cfg) {
  const out = {};
  for (const k of BAR_KEYS) {
    const v = cfg.bar?.[k];
    out[k] = v === "on" ? true : v === "off" ? false : !!game.settings.get(MODULE_ID, barSettingKey(k));
  }
  return out;
}

/** HP auslesen – dnd5e zuerst, danach ein paar gängige Pfade anderer Systeme. */
export function getHP(actor) {
  if (!actor) return null;
  const hp = foundry.utils.getProperty(actor, "system.attributes.hp")
    ?? foundry.utils.getProperty(actor, "system.hp")
    ?? foundry.utils.getProperty(actor, "system.health");
  if (!hp) return null;
  return {
    value: Number(hp.value) || 0,
    max: Number(hp.effectiveMax ?? hp.max) || 0,
    temp: Number(hp.temp) || 0
  };
}
