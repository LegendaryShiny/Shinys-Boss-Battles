import { MODULE_ID, BAR_KEYS, BAR_LABELS, barSettingKey, defaultConfig } from "./constants.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Konfigurationsfenster für einen Boss (gespeichert als Flag am Basis-Actor). */
export class BossConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, options = {}) {
    super({ ...options, id: `sbe-config-${actor.id}` });
    this.actor = actor;
  }

  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["sbe-config-app"],
    window: { icon: "fa-solid fa-dragon", resizable: true },
    position: { width: 560, height: "auto" },
    form: { handler: BossConfig.#onSubmit, closeOnSubmit: true }
  };

  static PARTS = {
    form: { template: `modules/${MODULE_ID}/templates/boss-config.hbs` }
  };

  get title() {
    return `Boss-Einstellungen: ${this.actor.name}`;
  }

  async _prepareContext() {
    const saved = foundry.utils.deepClone(this.actor.getFlag(MODULE_ID, "config") ?? {});
    const cfg = foundry.utils.mergeObject(defaultConfig(), saved, { inplace: false });
    const sel = (list, current) => list.map((o) => ({ ...o, selected: o.value === current }));
    return {
      cfg,
      actorName: this.actor.name,
      imageSources: sel([
        { value: "token", label: "Token-Bild" },
        { value: "actor", label: "Actor-Bild" },
        { value: "custom", label: "Eigenes Bild" }
      ], cfg.imageSource),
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
      })
    };
  }

  static async #onSubmit(event, form, formData) {
    const data = foundry.utils.expandObject(formData.object);
    await this.actor.setFlag(MODULE_ID, "config", data);
    ui.notifications.info(`Boss-Einstellungen für ${this.actor.name} gespeichert.`);
  }
}
