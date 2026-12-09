import { MODULE_ID, BAR_KEYS, barSettingKey, defaultConfig } from "./constants.js";

/*
 * Der Kampf-Zustand liegt in einer versteckten Welt-Einstellung:
 * { sceneId, tokenId, running, visible, triggered: [phaseIds] }
 * Ändert der GM sie, feuert onChange bei ALLEN Clients – so bleibt die Leiste
 * überall synchron, ohne dass wir dafür einen Socket brauchen.
 */
export function getState() {
  return foundry.utils.deepClone(game.settings.get(MODULE_ID, "state") ?? {});
}

export async function setState(patch) {
  const next = { ...getState(), ...patch };
  await game.settings.set(MODULE_ID, "state", next);
  return next;
}

export async function replaceState(next) {
  await game.settings.set(MODULE_ID, "state", next);
}

/** Das TokenDocument des gewählten Bosses (oder null). */
export function getBossToken() {
  const s = game.settings.get(MODULE_ID, "state");
  if (!s?.tokenId) return null;
  return game.scenes.get(s.sceneId)?.tokens.get(s.tokenId) ?? null;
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

/** Mittelpunkt und Größe eines Tokens in Pixeln, direkt aus dem Dokument berechnet. */
export function tokenCenter(doc) {
  const size = doc.parent?.dimensions?.size ?? canvas.dimensions.size;
  return {
    x: doc.x + (doc.width * size) / 2,
    y: doc.y + (doc.height * size) / 2,
    size: Math.max(doc.width, doc.height) * size
  };
}
