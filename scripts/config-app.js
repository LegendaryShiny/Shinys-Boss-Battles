import { MODULE_ID, BAR_KEYS, BAR_LABELS, barSettingKey, defaultConfig, newEffect, newPhase } from "./constants.js";
import { sequencerReady } from "./effects.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Formulardaten in eine saubere Konfiguration umwandeln. */
function normalize(data) {
  data.effects = Object.values(data.effects ?? {}).map((e) => ({
    id: e.id || foundry.utils.randomID(),
    label: e.label || "Effekt",
    file: (e.file ?? "").trim(),
    scale: Math.max(0.1, Number(e.scale) || 2)
  }));
  const ids = new Set(data.effects.map((e) => e.id));

  data.phases = Object.values(data.phases ?? {}).map((p) => ({
    id: p.id || foundry.utils.randomID(),
    name: p.name || "Phase",
    effects: Object.entries(p.fx ?? {}).filter(([id, on]) => on && ids.has(id)).map(([id]) => id),
    banner: !!p.banner,
    sound: p.sound ?? "",
    marker: (p.marker === null || p.marker === "" || p.marker === undefined)
      ? null
      : Math.min(99, Math.max(1, Number(p.marker)))
  }));

  if (!ids.has(data.arrivalEffect)) data.arrivalEffect = "";
  return data;
}

/** Konfigurationsfenster für einen Boss (gespeichert als Flag am Basis-Actor). */
export class BossConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  #cfg;

  constructor(actor, options = {}) {
    super({ ...options, id: `sbe-config-${actor.id}` });
    this.actor = actor;
    const saved = foundry.utils.deepClone(actor.getFlag(MODULE_ID, "config") ?? {});
    this.#cfg = foundry.utils.mergeObject(defaultConfig(), saved, { inplace: false });
  }

  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["sbe-config-app"],
    window: { icon: "fa-solid fa-dragon", resizable: true },
    position: { width: 680, height: 720 },
    form: { handler: BossConfig.#onSubmit, closeOnSubmit: true },
    actions: {
      addEffect: BossConfig.#onAddEffect,
      removeEffect: BossConfig.#onRemoveEffect,
      addPhase: BossConfig.#onAddPhase,
      removePhase: BossConfig.#onRemovePhase
    }
  };

  static PARTS = {
    form: { template: `modules/${MODULE_ID}/templates/boss-config.hbs`, scrollable: [".sbe-config-body"] }
  };

  get title() {
    return `Boss-Einstellungen: ${this.actor.name}`;
  }

  async _prepareContext() {
    const cfg = this.#cfg;
    const sel = (list, current) => list.map((o) => ({ ...o, selected: o.value === current }));
    return {
      cfg,
      actorName: this.actor.name,
      sequencer: sequencerReady(),
      imageSources: sel([
        { value: "token", label: "Token-Bild" },
        { value: "actor", label: "Actor-Bild" },
        { value: "custom", label: "Eigenes Bild" }
      ], cfg.imageSource),
      arrivalOptions: sel([
        { value: "", label: "— kein Effekt —" },
        ...cfg.effects.map((e) => ({ value: e.id, label: e.label }))
      ], cfg.arrivalEffect),
      barRows: BAR_KEYS.map((k) => {
        const global = game.settings.get(MODULE_ID, barSettingKey(k));
        return {
          key: k,
          label: BAR_LABELS[k],
          options: sel([
            { value: "", label: `Standard (${global ? "an" : "aus"})` },
            { value: "on", label: "An" },
            { value: "off", label: "Aus" }
          ], cfg.bar?.[k] ?? "")
        };
      }),
      phases: cfg.phases.map((p) => ({
        ...p,
        fxChoices: cfg.effects.map((e) => ({ id: e.id, label: e.label, on: p.effects.includes(e.id) }))
      }))
    };
  }

  /** Aktuellen (noch ungespeicherten) Formularinhalt übernehmen, bevor neu gerendert wird. */
  #syncFromForm() {
    const FDE = foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended;
    const data = normalize(foundry.utils.expandObject(new FDE(this.element).object));
    this.#cfg = { ...this.#cfg, ...data };
  }

  static async #onSubmit(event, form, formData) {
    const data = normalize(foundry.utils.expandObject(formData.object));
    await this.actor.setFlag(MODULE_ID, "config", data);
    ui.notifications.info(`Boss-Einstellungen für ${this.actor.name} gespeichert.`);
  }

  static #onAddEffect() {
    this.#syncFromForm();
    this.#cfg.effects.push(newEffect());
    this.render();
  }

  static #onRemoveEffect(event, target) {
    this.#syncFromForm();
    const [removed] = this.#cfg.effects.splice(Number(target.dataset.index), 1);
    if (removed) {
      for (const p of this.#cfg.phases) p.effects = p.effects.filter((id) => id !== removed.id);
      if (this.#cfg.arrivalEffect === removed.id) this.#cfg.arrivalEffect = "";
    }
    this.render();
  }

  static #onAddPhase() {
    this.#syncFromForm();
    this.#cfg.phases.push(newPhase(this.#cfg.phases.length + 1));
    this.render();
  }

  static #onRemovePhase(event, target) {
    this.#syncFromForm();
    this.#cfg.phases.splice(Number(target.dataset.index), 1);
    this.render();
  }
}
