import { REVEAL_TIMING } from "./constants.js";

/*
 * Alles, was jeder Client lokal anzeigt: Streifen, Abdunkeln, Kamerasprung.
 * Ausgelöst über den Socket (siehe socket.js).
 */

/** Der Streifen quer über den Bildschirm – für das Reveal und (kleiner) für Phasen. */
export function showStrip({ title, subtitle, image, color, small = false, duration = REVEAL_TIMING.strip }) {
  document.querySelector(".sbe-strip")?.remove();

  const el = document.createElement("div");
  el.className = "sbe-strip" + (small ? " sbe-strip-small" : "");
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

/** Reveal-Ablauf auf jedem Client: Streifen → dunkel → Sprung zum Boss → Lichtkegel → hell. */
export function runReveal(msg) {
  const T = REVEAL_TIMING;
  showStrip({ title: msg.name, subtitle: msg.epithet, image: msg.image, color: msg.color });

  document.getElementById("sbe-darkness")?.remove();
  const dark = document.createElement("div");
  dark.id = "sbe-darkness";
  document.body.append(dark);

  setTimeout(() => dark.classList.add("sbe-dark-on"), T.dark);
  setTimeout(() => {
    if (canvas?.scene?.id === msg.sceneId) canvas.pan({ x: msg.x, y: msg.y });
  }, T.pan);
  setTimeout(() => {
    const scale = canvas?.stage?.scale?.x ?? 1;
    dark.style.setProperty("--sbe-r", `${Math.round(msg.radius * scale)}px`);
  }, T.spot);
  setTimeout(() => dark.classList.add("sbe-dark-off"), T.lightUp);
  setTimeout(() => dark.remove(), T.end);
}
