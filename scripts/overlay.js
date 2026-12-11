import { STRIP_DURATION } from "./constants.js";

/** Der Reveal-Streifen quer über den Bildschirm. Läuft auf jedem Client lokal. */
export function showStrip({ title, subtitle, image, color, duration = STRIP_DURATION }) {
  document.querySelector(".sbe-strip")?.remove();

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

  document.body.append(el);
  setTimeout(() => el.classList.add("sbe-out"), Math.max(duration - 600, 300));
  setTimeout(() => el.remove(), duration);
}
