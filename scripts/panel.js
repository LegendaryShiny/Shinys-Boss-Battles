import { getBossEntries, getConfig, getHP, configActor, tokenFor } from "./state.js";
import { addBoss, removeBoss, setChecked, startChecked, toggleBar, endBoss, endAll } from "./encounter.js";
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
    position: { width: 340, height: "auto", left: 110, top: 110 },
    actions: {
      pick: BossPanel.#pick,
      cancelPick: BossPanel.#cancelPick,
      check: (event, target) => setChecked(target.dataset.id, target.checked),
      settings: BossPanel.#settings,
      remove: (event, target) => removeBoss(target.dataset.id),
      toggleBar: (event, target) => toggleBar(target.dataset.id),
      end: (event, target) => endBoss(target.dataset.id),
      endAll: () => endAll(),
      reveal: () => BossPanel.#start(true),
      quick: () => BossPanel.#start(false)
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

  /* ---------- Boss hinzufügen ---------- */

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
    await addBoss(tokenDoc);
    BossPanel.refresh();
  }

  static #settings(event, target) {
    const entry = getBossEntries().find((b) => b.tokenId === target.dataset.id);
    const actor = configActor(entry ? tokenFor(entry) : null);
    if (actor) new BossConfig(actor).render({ force: true });
  }

  static async #start(reveal) {
    if (BossPanel.busy) return;
    BossPanel.busy = true;
    BossPanel.refresh();
    try {
      await startChecked({ reveal });
    } finally {
      BossPanel.busy = false;
      BossPanel.refresh();
    }
  }

  /* ---------- Darstellung ---------- */

  async _prepareContext() {
    const bosses = getBossEntries().map((b) => {
      const cfg = getConfig(b.token);
      const hp = getHP(b.token.actor) ?? { value: 0, max: 0 };
      return {
        id: b.tokenId,
        name: cfg.displayName,
        image: cfg.displayImage,
        checked: !!b.checked,
        running: !!b.running,
        visible: !!b.visible,
        hp,
        pct: hp.max ? Math.max(0, Math.min(100, (hp.value / hp.max) * 100)) : 0
      };
    });
    return { bosses, picking: BossPanel.picking, busy: BossPanel.busy };
  }

  async _renderHTML({ bosses, picking, busy }) {
    const el = document.createElement("div");
    el.className = "sbe-pnl";

    if (picking) {
      el.innerHTML = `
        <p class="sbe-pnl-hint"><i class="fa-solid fa-crosshairs"></i> Klicke den Boss-Token auf der Karte an …</p>
        <button type="button" data-action="cancelPick">Abbrechen</button>`;
      return el;
    }

    const rows = bosses.map((b) => `
      <li class="sbe-pnl-boss ${b.running ? "sbe-running" : ""}">
        ${b.running
          ? `<i class="fa-solid fa-shield-halved sbe-pnl-state" data-tooltip="Im Kampf"></i>`
          : `<input type="checkbox" data-action="check" data-id="${b.id}" ${b.checked ? "checked" : ""} data-tooltip="Beim nächsten Start dabei">`}
        ${b.image ? `<img src="${esc(b.image)}" alt="">` : ""}
        <div class="sbe-pnl-info">
          <div class="sbe-pnl-name">${esc(b.name)}</div>
          ${b.running
            ? `<div class="sbe-pnl-hp"><div style="width:${b.pct}%"></div></div><div class="sbe-pnl-hptext">${b.hp.value}/${b.hp.max} HP</div>`
            : `<div class="sbe-pnl-hptext">bereit</div>`}
        </div>
        <div class="sbe-pnl-actions">
          <button type="button" data-action="settings" data-id="${b.id}" data-tooltip="Einstellungen"><i class="fa-solid fa-gear"></i></button>
          ${b.running ? `
            <button type="button" data-action="toggleBar" data-id="${b.id}" data-tooltip="Leiste ${b.visible ? "für alle ausblenden" : "für alle einblenden"}" ${busy ? "disabled" : ""}><i class="fa-solid fa-eye${b.visible ? "-slash" : ""}"></i></button>
            <button type="button" data-action="end" data-id="${b.id}" data-tooltip="Kampf für diesen Boss beenden" ${busy ? "disabled" : ""}><i class="fa-solid fa-flag-checkered"></i></button>`
          : `<button type="button" data-action="remove" data-id="${b.id}" data-tooltip="Aus der Liste nehmen"><i class="fa-solid fa-xmark"></i></button>`}
        </div>
      </li>`).join("");

    const waiting = bosses.filter((b) => !b.running);
    const anyRunning = bosses.some((b) => b.running);
    const startDisabled = busy || !waiting.some((b) => b.checked) ? "disabled" : "";

    el.innerHTML = `
      ${bosses.length ? `<ul class="sbe-pnl-list">${rows}</ul>` : `<p class="sbe-pnl-hint">Noch kein Boss in der Liste.</p>`}
      <button type="button" data-action="pick"><i class="fa-solid fa-plus"></i> Boss hinzufügen</button>
      ${waiting.length ? `
        <h4>Angehakte starten</h4>
        <div class="sbe-pnl-row">
          <button type="button" data-action="reveal" ${startDisabled}><i class="fa-solid fa-masks-theater"></i> Mit Reveal</button>
          <button type="button" data-action="quick" ${startDisabled}><i class="fa-solid fa-bolt"></i> Ohne Intro</button>
        </div>` : ""}
      ${anyRunning ? `<button type="button" data-action="endAll" ${busy ? "disabled" : ""}><i class="fa-solid fa-flag-checkered"></i> Alle Kämpfe beenden</button>` : ""}`;
    return el;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }
}
