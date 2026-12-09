import { MODULE_ID } from "./constants.js";
import { getState, getBossToken, getConfig, getHP, barOptions } from "./state.js";

let barEl = null;
let lastPct = null;

function ensureBar() {
  if (barEl?.isConnected) return barEl;
  barEl = document.createElement("div");
  barEl.id = "sbe-bossbar";
  barEl.innerHTML = `
    <div class="sbe-bar-head">
      <img class="sbe-bar-portrait" alt="">
      <span class="sbe-bar-name"></span>
      <span class="sbe-bar-epithet"></span>
      <span class="sbe-bar-info"></span>
    </div>
    <div class="sbe-bar-track">
      <div class="sbe-bar-lag"></div>
      <div class="sbe-bar-fill"></div>
      <div class="sbe-bar-temp"></div>
      <div class="sbe-bar-ticks"></div>
    </div>`;
  document.body.append(barEl);
  lastPct = null;
  return barEl;
}

export function removeBar() {
  barEl?.remove();
  barEl = null;
  lastPct = null;
}

export function refreshBar() {
  const state = getState();
  const tokenDoc = getBossToken();
  if (!tokenDoc || !state.running || !state.visible || canvas?.scene?.id !== state.sceneId) return removeBar();

  const hp = getHP(tokenDoc.actor);
  if (!hp?.max) return removeBar();

  const cfg = getConfig(tokenDoc);
  const opt = barOptions(cfg);
  const isGM = game.user.isGM;
  const el = ensureBar();

  // Position (Client-Einstellung, damit jede:r sie an die eigene UI anpassen kann)
  const pos = game.settings.get(MODULE_ID, "barPosition");
  const offset = game.settings.get(MODULE_ID, "barOffset");
  el.style.top = pos === "top" ? `${offset}px` : "";
  el.style.bottom = pos === "bottom" ? `${offset}px` : "";
  el.classList.toggle("sbe-bottom", pos === "bottom");

  el.querySelector(".sbe-bar-portrait").src = cfg.displayImage;
  el.querySelector(".sbe-bar-name").textContent = cfg.displayName;
  el.querySelector(".sbe-bar-epithet").textContent = cfg.epithet;

  const pct = Math.max(0, Math.min(100, (hp.value / hp.max) * 100));
  el.querySelector(".sbe-bar-fill").style.width = `${pct}%`;
  el.querySelector(".sbe-bar-lag").style.width = `${pct}%`;
  el.querySelector(".sbe-bar-temp").style.width = `${Math.min(100, (hp.temp / hp.max) * 100)}%`;

  // Farbe: Bossfarbe oder Grün → Gelb → Rot je nach HP (Farbton 120° = grün, 0° = rot)
  const fill = opt.colorByHP ? `hsl(${Math.round(pct * 1.2)}, 80%, 42%)` : cfg.color;
  el.style.setProperty("--sbe-color", cfg.color);
  el.style.setProperty("--sbe-fill", fill);

  // Treffer-Aufblitzen, wenn die HP sinken
  if (lastPct !== null && pct < lastPct) {
    el.classList.remove("sbe-hit");
    void el.offsetWidth;
    el.classList.add("sbe-hit");
  }
  lastPct = pct;
  el.classList.toggle("sbe-defeated", hp.value <= 0);

  // Textanzeige: Spieler laut Optionen, der GM sieht HP immer
  const parts = [];
  if (opt.percent) parts.push(`${Math.round(pct)} %`);
  if (opt.hp || isGM) parts.push(`${hp.value}/${hp.max}${hp.temp ? ` (+${hp.temp})` : ""}`);
  el.querySelector(".sbe-bar-info").textContent = parts.join(" · ");

  // Phasen-Markierungen: Spieler laut Optionen, der GM sieht sie immer
  const ticks = el.querySelector(".sbe-bar-ticks");
  const triggered = state.triggered ?? [];
  if (opt.markers || isGM) {
    ticks.replaceChildren(...cfg.phases.filter((p) => p.marker != null).map((p) => {
      const t = document.createElement("div");
      t.className = "sbe-tick" + (triggered.includes(p.id) ? " sbe-passed" : "");
      t.style.left = `${p.marker}%`;
      if (isGM) t.dataset.tooltip = `${p.name} (${p.marker} %)`;
      return t;
    }));
  } else {
    ticks.replaceChildren();
  }
}
