import { STRIP_STAGGER, stripTotal } from "./constants.js";

/*
 * Reveal-Streifen, läuft auf jedem Client lokal.
 * Alle Streifen werden sofort (unsichtbar) angelegt, damit nichts verrutscht,
 * und dann nacheinander eingeblendet. Am Ende verschwinden alle gemeinsam.
 */
export function showStrips({ strips = [], duration = stripTotal(strips.length) }) {
  document.getElementById("sbe-strips")?.remove();
  if (!strips.length) return;

  const box = document.createElement("div");
  box.id = "sbe-strips";
  const n = strips.length;
  box.style.setProperty("--sbe-h", `${n <= 1 ? 170 : n === 2 ? 140 : n === 3 ? 115 : 95}px`);

  const els = strips.map(buildStrip);
  box.append(...els);
  document.body.append(box);

  els.forEach((el, i) => setTimeout(() => el.classList.add("sbe-show"), i * STRIP_STAGGER));
  setTimeout(() => box.classList.add("sbe-out"), Math.max(duration - 600, 300));
  setTimeout(() => box.remove(), duration);
}

function buildStrip({ title, subtitle, image, color }) {
  const el = document.createElement("div");
  el.className = "sbe-strip";
  el.style.setProperty("--sbe-color", color);
  el.innerHTML = `
    <div class="sbe-strip-band">
      <div class="sbe-strip-portrait"><img alt=""></div>
      <div class="sbe-strip-text">
        <div class="sbe-strip-title"></div>
        <div class="sbe-strip-sub"></div>
      </div>
    </div>`;

  // textContent statt innerHTML: Namen werden nie als HTML interpretiert.
  el.querySelector(".sbe-strip-title").textContent = title ?? "";
  el.querySelector(".sbe-strip-sub").textContent = subtitle ?? "";
  const img = el.querySelector(".sbe-strip-portrait img");
  if (image) img.src = image;
  else el.querySelector(".sbe-strip-portrait").remove();
  return el;
}
