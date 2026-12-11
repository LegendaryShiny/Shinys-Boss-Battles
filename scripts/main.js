import { MODULE_ID, SOCKET, BAR_KEYS, BAR_LABELS, barSettingKey } from "./constants.js";
import { getBossToken, configActor } from "./state.js";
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

  // Pro Spieler: wo die Leiste sitzt
  game.settings.register(MODULE_ID, "barPosition", {
    name: "Position der Boss-Leiste",
    scope: "client",
    config: true,
    type: String,
    choices: { top: "Oben", bottom: "Unten" },
    default: "bottom",
    onChange: () => refreshBar()
  });

  game.settings.register(MODULE_ID, "barOffset", {
    name: "Abstand der Boss-Leiste zum Bildschirmrand",
    hint: "In Pixeln – praktisch, wenn andere Module im Weg sind.",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 0, max: 300, step: 5 },
    default: 50,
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

/* Auswahlmodus: der nächste angeklickte Token wird der Boss. */
Hooks.on("controlToken", (token, controlled) => {
  if (controlled && BossPanel.picking && game.user.isGM) BossPanel.finishPick(token.document);
});

/* HP-Änderungen am Boss erkennen – verknüpfte und unverknüpfte Tokens. */
function onBossChanged() {
  refreshBar();
  BossPanel.refresh();
}

Hooks.on("updateActor", (actor) => {
  const boss = getBossToken();
  if (!boss) return;
  if (actor.uuid === boss.actor?.uuid || actor === configActor(boss)) onBossChanged();
});

Hooks.on("updateToken", (doc) => {
  const boss = getBossToken();
  if (boss && doc.id === boss.id) onBossChanged();
});
