import { MODULE_ID, COMPACT_WIDTH, TINY_WIDTH } from "./constants.js";
import { getState, tokenFor, getConfig, getHP, barOptions } from "./state.js";

let container = null;          // #sbe-bossbars – hält alle offenen Leisten
let dock = null;               // #sbe-bossdock – eingeklappte Leisten unten links neben der Seitenleiste
const bars = new Map();        // tokenId → Leisten-Element
const hidden = new Set();      // tokenIds, die DIESER Spieler eingeklappt hat
let observer = null;

function ensureContainer() {
  if (container?.isConnected) return container;
  container = document.createElement("div");
  container.id = "sbe-bossbars";
  document.body.append(container);
  watchLayout();
  return container;
}

function ensureDock() {
  if (dock?.isConnected) return dock;
  dock = document.createElement("div");
  dock.id = "sbe-bossdock";
  document.body.append(dock);
  return dock;
}

function removeAll() {
  container?.remove();
  container = null;
  dock?.remove();
  dock = null;
  bars.clear();
  observer?.disconnect();
  observer = null;
}

/*
 * Die Leisten richten sich am freien Bereich zwischen Werkzeugleiste und Sidebar aus
 * (#ui-middle in Foundry v13/v14), nicht am ganzen Bildschirm.
 */
function watchLayout() {
  observer?.disconnect();
  const middle = document.getElementById("ui-middle");
  const players = document.getElementById("players");
  if ("ResizeObserver" in window) {
    observer = new ResizeObserver(() => layoutBar());
    if (middle) observer.observe(middle);
    if (players) observer.observe(players); // Spielerliste auf-/zuklappen verschiebt das Dock
    const sidebar = document.getElementById("sidebar");
    if (sidebar) observer.observe(sidebar);  // Seitenleiste ein-/ausklappen ebenso
  }
}

/** Freier Bereich zwischen Werkzeugleiste und Sidebar (#ui-middle), ohne in die Sidebar zu ragen. */
function freeArea() {
  const r = document.getElementById("ui-middle")?.getBoundingClientRect();
  const left = r?.width ? r.left : 0;
  let right = r?.width ? r.right : window.innerWidth;
  const side = document.getElementById("sidebar")?.getBoundingClientRect();
  if (side?.width && side.left > left && side.left < right) right = side.left;
  return { left, width: right - left };
}

export function layoutBar() {
  layoutDock();
  if (!container?.isConnected) return;
  const { left, width } = freeArea();

  const barWidth = Math.max(180, Math.min(760, width - 32));
  container.style.left = `${left + width / 2}px`;
  container.style.width = `${barWidth}px`;
  container.classList.toggle("sbe-compact", barWidth < COMPACT_WIDTH);
  container.classList.toggle("sbe-tiny", barWidth < TINY_WIDTH);
}

/** Das Dock sitzt unten links neben der Seitenleiste, auf Höhe der Unterkante der Spielerliste. */
function layoutDock() {
  if (!dock?.isConnected) return;
  const side = document.getElementById("sidebar")?.getBoundingClientRect();
  const p = document.getElementById("players")?.getBoundingClientRect();
  dock.style.right = `${side?.width ? window.innerWidth - side.left + 8 : 16}px`;
  dock.style.bottom = `${p?.height ? Math.max(8, window.innerHeight - p.bottom) : 16}px`;
}

function buildBar(id) {
  const el = document.createElement("div");
  el.className = "sbe-bossbar";
  el.innerHTML = `
    <img class="sbe-bar-portrait" alt="">
    <div class="sbe-bar-main">
      <div class="sbe-bar-head">
        <span class="sbe-bar-name"></span>
        <span class="sbe-bar-epithet"></span>
        <span class="sbe-bar-info"></span>
      </div>
      <div class="sbe-bar-track">
        <div class="sbe-bar-lag"></div>
        <div class="sbe-bar-fill"></div>
        <div class="sbe-bar-temp"></div>
      </div>
    </div>
    <div class="sbe-bar-toggle-wrap themed theme-dark">
      <button type="button" class="sbe-bar-toggle"></button>
    </div>`;
  el.querySelector(".sbe-bar-toggle").addEventListener("click", () => {
    if (hidden.has(id)) hidden.delete(id);
    else hidden.add(id);
    refreshBar();
  });
  return el;
}

export function refreshBar() {
  const { bosses } = getState();

  // Einklappen gilt nur, solange der jeweilige Boss im Kampf ist
  for (const id of [...hidden]) {
    if (!bosses.some((b) => b.tokenId === id && b.running)) hidden.delete(id);
  }

  const sceneId = canvas?.scene?.id;
  const shown = bosses
    .filter((b) => b.running && b.visible && b.sceneId === sceneId)
    .map((b) => ({ id: b.tokenId, token: tokenFor(b) }))
    .filter((b) => b.token && getHP(b.token.actor)?.max);

  if (!shown.length) return removeAll();
  const box = ensureContainer();

  const pos = game.settings.get(MODULE_ID, "barPosition");
  const offset = game.settings.get(MODULE_ID, "barOffset");
  box.style.top = pos === "top" ? `${offset}px` : "";
  box.style.bottom = pos === "bottom" ? `${offset}px` : "";
  box.classList.toggle("sbe-bottom", pos === "bottom");

  // Leisten von Bossen entfernen, die nicht mehr angezeigt werden
  for (const [id, el] of bars) {
    if (!shown.some((b) => b.id === id)) {
      el.remove();
      bars.delete(id);
    }
  }

  // Offene Leisten oben/unten wie eingestellt, eingeklappte ins Dock neben der Seitenleiste
  if (shown.some((b) => hidden.has(b.id))) ensureDock();
  for (const { id, token } of shown) {
    let el = bars.get(id);
    if (!el) {
      el = buildBar(id);
      bars.set(id, el);
    }
    const target = hidden.has(id) ? dock : box;
    if (el.parentElement !== target) target.append(el);
    renderBar(el, token, hidden.has(id));
  }
  if (dock && !dock.children.length) {
    dock.remove();
    dock = null;
  }
  layoutBar();
}

function renderBar(el, tokenDoc, isHidden) {
  const hp = getHP(tokenDoc.actor);
  const cfg = getConfig(tokenDoc);
  const opt = barOptions(cfg);

  el.querySelector(".sbe-bar-portrait").src = cfg.displayImage;
  el.querySelector(".sbe-bar-name").textContent = cfg.displayName;
  el.querySelector(".sbe-bar-epithet").textContent = cfg.epithet;

  const pct = Math.max(0, Math.min(100, (hp.value / hp.max) * 100));
  el.querySelector(".sbe-bar-fill").style.width = `${pct}%`;
  el.querySelector(".sbe-bar-lag").style.width = `${pct}%`;
  el.querySelector(".sbe-bar-temp").style.width = `${Math.min(100, (hp.temp / hp.max) * 100)}%`;

  // Farbe: Bossfarbe oder Grün → Gelb → Rot je nach HP (Farbton 120° = grün, 0° = rot)
  el.style.setProperty("--sbe-color", cfg.color);
  el.style.setProperty("--sbe-fill", opt.colorByHP ? `hsl(${Math.round(pct * 1.2)}, 80%, 42%)` : cfg.color);

  // Treffer-Aufblitzen, wenn die HP sinken
  const last = el.dataset.pct === undefined ? null : Number(el.dataset.pct);
  if (last !== null && pct < last) {
    el.classList.remove("sbe-hit");
    void el.offsetWidth;
    el.classList.add("sbe-hit");
  }
  el.dataset.pct = String(pct);
  el.classList.toggle("sbe-defeated", hp.value <= 0);

  // Textanzeige: Spieler laut Optionen, der GM sieht HP immer
  const parts = [];
  if (opt.percent) parts.push(`${Math.round(pct)} %`);
  if (opt.hp || game.user.isGM) parts.push(`${hp.value}/${hp.max}${hp.temp ? ` (+${hp.temp})` : ""}`);
  el.querySelector(".sbe-bar-info").textContent = parts.join(" · ");

  // Ein-/Ausklappen für diesen Spieler
  el.classList.toggle("sbe-collapsed", isHidden);
  const toggle = el.querySelector(".sbe-bar-toggle");
  toggle.innerHTML = `<i class="fa-solid ${isHidden ? "fa-eye" : "fa-eye-slash"}"></i>`;
  toggle.dataset.tooltip = isHidden ? "Boss-Leiste einblenden" : "Boss-Leiste für mich ausblenden";
  toggle.setAttribute("aria-label", toggle.dataset.tooltip);
}
