import { MODULE_ID, COMPACT_WIDTH, TINY_WIDTH } from "./constants.js";
import { getState, getBossToken, getConfig, getHP, barOptions } from "./state.js";

let barEl = null;
let lastPct = null;
let observer = null;
let userHidden = false; // nur für diesen Spieler, gilt bis zum Ende des Kampfes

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
      <button type="button" class="sbe-bar-toggle"></button>
    </div>
    <div class="sbe-bar-track">
      <div class="sbe-bar-lag"></div>
      <div class="sbe-bar-fill"></div>
      <div class="sbe-bar-temp"></div>
    </div>`;
  barEl.querySelector(".sbe-bar-toggle").addEventListener("click", () => {
    userHidden = !userHidden;
    refreshBar();
  });
  document.body.append(barEl);
  lastPct = null;
  watchLayout();
  return barEl;
}

export function removeBar() {
  barEl?.remove();
  barEl = null;
  lastPct = null;
  observer?.disconnect();
  observer = null;
}

/*
 * Die Leiste richtet sich am freien Bereich zwischen Werkzeugleiste und Sidebar aus
 * (#ui-middle in Foundry v13/v14), nicht am ganzen Bildschirm. Ändert sich dessen Größe
 * (Fenster kleiner, Sidebar eingeklappt), passt sich die Leiste sofort an.
 */
function watchLayout() {
  observer?.disconnect();
  const middle = document.getElementById("ui-middle");
  if (middle && "ResizeObserver" in window) {
    observer = new ResizeObserver(() => layoutBar());
    observer.observe(middle);
  }
}

export function layoutBar() {
  if (!barEl?.isConnected) return;
  const middle = document.getElementById("ui-middle");
  const r = middle?.getBoundingClientRect();
  const left = r?.width ? r.left : 0;
  let right = r?.width ? r.right : window.innerWidth;
  // Sicherheitshalber: nie in die Sidebar (Chat usw.) hineinragen
  const side = document.getElementById("sidebar")?.getBoundingClientRect();
  if (side?.width && side.left > left && side.left < right) right = side.left;
  const width = right - left;

  const barWidth = Math.max(160, Math.min(720, width - 32));
  barEl.style.left = `${left + width / 2}px`;
  barEl.style.width = `${barWidth}px`;
  barEl.classList.toggle("sbe-compact", barWidth < COMPACT_WIDTH);
  barEl.classList.toggle("sbe-tiny", barWidth < TINY_WIDTH);
}

export function refreshBar() {
  const state = getState();
  if (!state.running) userHidden = false; // nächster Kampf startet wieder sichtbar
  const tokenDoc = getBossToken();
  if (!tokenDoc || !state.running || !state.visible || canvas?.scene?.id !== state.sceneId) return removeBar();

  const hp = getHP(tokenDoc.actor);
  if (!hp?.max) return removeBar();

  const cfg = getConfig(tokenDoc);
  const opt = barOptions(cfg);
  const isGM = game.user.isGM;
  const el = ensureBar();

  // Position oben/unten (Client-Einstellung)
  const pos = game.settings.get(MODULE_ID, "barPosition");
  const offset = game.settings.get(MODULE_ID, "barOffset");
  el.style.top = pos === "top" ? `${offset}px` : "";
  el.style.bottom = pos === "bottom" ? `${offset}px` : "";
  el.classList.toggle("sbe-bottom", pos === "bottom");
  el.classList.toggle("sbe-collapsed", userHidden);
  const toggle = el.querySelector(".sbe-bar-toggle");
  toggle.innerHTML = `<i class="fa-solid ${userHidden ? "fa-eye" : "fa-eye-slash"}"></i>`;
  toggle.dataset.tooltip = userHidden ? "Boss-Leiste einblenden" : "Boss-Leiste für mich ausblenden";
  toggle.setAttribute("aria-label", toggle.dataset.tooltip);
  layoutBar();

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
}
