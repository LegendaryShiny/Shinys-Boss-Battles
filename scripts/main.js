import { MODULE_ID, SOCKET, BAR_KEYS, BAR_LABELS, barSettingKey } from "./constants.js";
import { getState, getBossEntries, configActor } from "./state.js";
import { handleMessage } from "./socket.js";
import { refreshBar, layoutBar } from "./bar.js";
import { BossPanel } from "./panel.js";

Hooks.once("init", () => {
  // Versteckter Kampf-Zustand (Welt). onChange läuft bei allen Clients.
  game.settings.register(MODULE_ID, "state", {
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => { refreshBar(); BossPanel.refresh(); }
  });

  // Globale Standards für die HP-Leiste (pro Boss überschreibbar)
  for (const k of BAR_KEYS) {
    game.settings.register(MODULE_ID, barSettingKey(k), {
      name: `Boss-Leiste: ${BAR_LABELS[k]}`,
      hint: "Standard für alle Bosse. In den Boss-Einstellungen kannst du das pro Boss ändern.",
      scope: "world",
      config: true,
      type: Boolean,
      default: false,
      onChange: () => refreshBar()
    });
  }

  // Position der Leiste – legt der GM für alle fest
  game.settings.register(MODULE_ID, "barPosition", {
    name: "Position der Boss-Leiste",
    scope: "world",
    config: true,
    type: String,
    choices: { top: "Oben", bottom: "Unten" },
    default: "top",
    onChange: () => refreshBar()
  });

  game.settings.register(MODULE_ID, "barOffset", {
    name: "Abstand der Boss-Leiste zum Bildschirmrand",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 0, max: 300, step: 5 },
    default: 12,
    onChange: () => refreshBar()
  });
});

Hooks.once("ready", () => {
  game.socket.on(SOCKET, handleMessage);
  refreshBar();
});

/* Drachen-Button in der Token-Werkzeugleiste links (nur GM). */
Hooks.on("getSceneControlButtons", (controls) => {
  if (!game.user.isGM) return;
  const tokens = controls.tokens ?? controls.token;
  if (!tokens?.tools) return;
  tokens.tools.sbeBoss = {
    name: "sbeBoss",
    title: "Bosskampf",
    icon: "fa-solid fa-dragon",
    order: Object.keys(tokens.tools).length + 1,
    button: true,
    visible: true,
    onChange: () => BossPanel.toggle()
  };
});

Hooks.on("canvasReady", () => refreshBar());
window.addEventListener("resize", () => layoutBar());
// Sidebar ein-/ausklappen verändert den freien Bereich
Hooks.on("collapseSidebar", () => setTimeout(layoutBar, 250));

/* Auswahlmodus: der nächste angeklickte Token kommt in die Bossliste. */
Hooks.on("controlToken", (token, controlled) => {
  if (controlled && BossPanel.picking && game.user.isGM) BossPanel.finishPick(token.document);
});

/* HP-Änderungen an einem Boss erkennen – verknüpfte und unverknüpfte Tokens. */
function onBossChanged() {
  refreshBar();
  BossPanel.refresh();
}

Hooks.on("updateActor", (actor) => {
  const isBoss = getBossEntries().some((b) => actor.uuid === b.token.actor?.uuid || actor === configActor(b.token));
  if (isBoss) onBossChanged();
});

Hooks.on("updateToken", (doc) => {
  if (getState().bosses.some((b) => b.tokenId === doc.id)) onBossChanged();
});

/* Wird ein Boss-Token gelöscht, verschwindet seine Leiste. */
Hooks.on("deleteToken", (doc) => {
  if (getState().bosses.some((b) => b.tokenId === doc.id)) onBossChanged();
});
