import { getState, getBossToken, getConfig, getHP, configActor } from "./state.js";
import {
  pickBoss, clearBoss, startReveal, startWithoutIntro, toggleBar, endEncounter, triggerPhase
} from "./encounter.js";
import { BossConfig } from "./config-app.js";

const { ApplicationV2 } = foundry.applications.api;
const esc = (s) => Handlebars.escapeExpression(s ?? "");

/** Das Bosskampf-Fenster – geöffnet über den Drachen-Button in der Token-Werkzeugleiste. */
export class BossPanel extends ApplicationV2 {
  static instance = null;
  static picking = false;
  static busy = false;

  static DEFAULT_OPTIONS = {
    id: "sbe-panel",
    classes: ["sbe-panel"],
    window: { title: "Bosskampf", icon: "fa-solid fa-dragon", resizable: false },
    position: { width: 300, height: "auto", left: 110, top: 110 },
    actions: {
      pick: BossPanel.#pick,
      cancelPick: BossPanel.#cancelPick,
      clear: () => clearBoss(),
      settings: BossPanel.#settings,
      reveal: BossPanel.#reveal,
      quick: () => startWithoutIntro(),
      toggleBar: () => toggleBar(),
      end: () => endEncounter(),
      phase: (event, target) => triggerPhase(target.dataset.phaseId)
    }
  };

  static toggle() {
    if (!game.user.isGM) return;
    const app = (this.instance ??= new BossPanel());
    if (app.rendered) app.close();
    else app.render({ force: true });
  }

  static refresh() {
    if (this.instance?.rendered) this.instance.render();
  }

  /* ---------- Boss auswählen ---------- */

  static #pick() {
    BossPanel.picking = true;
    canvas.tokens?.activate();
    canvas.tokens?.releaseAll();
    ui.notifications.info("Klicke den Boss-Token auf der Karte an.");
    BossPanel.refresh();
  }

  static #cancelPick() {
    BossPanel.picking = false;
    BossPanel.refresh();
  }

  /** Wird vom controlToken-Hook aufgerufen, wenn im Auswahlmodus ein Token angeklickt wird. */
  static async finishPick(tokenDoc) {
    BossPanel.picking = false;
    await pickBoss(tokenDoc);
    BossPanel.refresh();
  }

  static #settings() {
    const actor = configActor(getBossToken());
    if (actor) new BossConfig(actor).render({ force: true });
  }

  static async #reveal() {
    if (BossPanel.busy) return;
    BossPanel.busy = true;
    BossPanel.refresh();
    try {
      await startReveal();
    } finally {
      BossPanel.busy = false;
      BossPanel.refresh();
    }
  }

  /* ---------- Darstellung ---------- */

  async _prepareContext() {
    const state = getState();
    const boss = getBossToken();
    if (!boss) return { boss: null, picking: BossPanel.picking };

    const cfg = getConfig(boss);
    const hp = getHP(boss.actor) ?? { value: 0, max: 0 };
    const triggered = state.triggered ?? [];
    return {
      picking: BossPanel.picking,
      busy: BossPanel.busy,
      running: !!state.running,
      visible: !!state.visible,
      boss: { name: cfg.displayName, epithet: cfg.epithet, image: cfg.displayImage },
      hp,
      pct: hp.max ? Math.max(0, Math.min(100, (hp.value / hp.max) * 100)) : 0,
      phases: cfg.phases.map((p) => ({ id: p.id, name: p.name, done: triggered.includes(p.id) }))
    };
  }

  async _renderHTML(ctx) {
    const el = document.createElement("div");
    el.className = "sbe-pnl";

    if (ctx.picking) {
      el.innerHTML = `
        <p class="sbe-pnl-hint"><i class="fa-solid fa-crosshairs"></i> Klicke den Boss-Token auf der Karte an …</p>
        <button type="button" data-action="cancelPick">Abbrechen</button>`;
      return el;
    }

    if (!ctx.boss) {
      el.innerHTML = `
        <p class="sbe-pnl-hint">Noch kein Boss gewählt.</p>
        <button type="button" data-action="pick"><i class="fa-solid fa-crosshairs"></i> Boss wählen</button>`;
      return el;
    }

    const head = `
      <div class="sbe-pnl-boss">
        ${ctx.boss.image ? `<img src="${esc(ctx.boss.image)}" alt="">` : ""}
        <div>
          <div class="sbe-pnl-name">${esc(ctx.boss.name)}</div>
          ${ctx.boss.epithet ? `<div class="sbe-pnl-epithet">${esc(ctx.boss.epithet)}</div>` : ""}
        </div>
      </div>
      <div class="sbe-pnl-row">
        <button type="button" data-action="settings"><i class="fa-solid fa-gear"></i> Einstellungen</button>
        <button type="button" data-action="pick" ${ctx.running ? "disabled" : ""}><i class="fa-solid fa-crosshairs"></i> Anderer Boss</button>
      </div>`;

    if (!ctx.running) {
      el.innerHTML = `${head}
        <h4>Kampf starten</h4>
        <div class="sbe-pnl-row">
          <button type="button" data-action="reveal" ${ctx.busy ? "disabled" : ""}><i class="fa-solid fa-masks-theater"></i> Mit Reveal</button>
          <button type="button" data-action="quick" ${ctx.busy ? "disabled" : ""}><i class="fa-solid fa-bolt"></i> Ohne Intro</button>
        </div>
        <button type="button" class="sbe-pnl-subtle" data-action="clear">Auswahl aufheben</button>`;
      return el;
    }

    const phases = ctx.phases.length
      ? ctx.phases.map((p) => `
          <button type="button" class="sbe-pnl-phase ${p.done ? "sbe-done" : ""}" data-action="phase" data-phase-id="${p.id}">
            <i class="fa-solid ${p.done ? "fa-check" : "fa-play"}"></i> ${esc(p.name)}
          </button>`).join("")
      : `<p class="sbe-pnl-hint">Keine Phasen angelegt – unter „Einstellungen“ hinzufügen.</p>`;

    el.innerHTML = `${head}
      <div class="sbe-pnl-hp"><div style="width:${ctx.pct}%"></div></div>
      <p class="sbe-pnl-hptext">${ctx.hp.value}/${ctx.hp.max} HP</p>
      <h4>Phasen</h4>
      <div class="sbe-pnl-phases">${phases}</div>
      <div class="sbe-pnl-row">
        <button type="button" data-action="toggleBar" ${ctx.busy ? "disabled" : ""}><i class="fa-solid fa-eye${ctx.visible ? "-slash" : ""}"></i> Leiste ${ctx.visible ? "aus" : "ein"}</button>
        <button type="button" data-action="end" ${ctx.busy ? "disabled" : ""}><i class="fa-solid fa-flag-checkered"></i> Kampf beenden</button>
      </div>`;
    return el;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }
}
