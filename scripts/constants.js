export const MODULE_ID = "shinys-boss-encounters";
export const SOCKET = `module.${MODULE_ID}`;

/** Optionen der HP-Leiste: global in den Moduleinstellungen, pro Boss überschreibbar. */
export const BAR_KEYS = ["percent", "hp", "markers", "colorByHP"];
export const BAR_LABELS = {
  percent: "Prozentwert anzeigen",
  hp: "Genaue HP anzeigen",
  markers: "Phasen-Markierungen anzeigen",
  colorByHP: "Farbe nach HP (Grün → Gelb → Rot)"
};
export const barSettingKey = (k) => `bar${k[0].toUpperCase()}${k.slice(1)}`;

/** Zeitplan des Reveals in Millisekunden ab Start. */
export const REVEAL_TIMING = {
  strip: 4000,   // so lange steht der Streifen
  dark: 3400,    // Karte wird dunkel
  pan: 4200,     // Kamera springt (im Dunkeln) zum Boss
  spot: 4500,    // Lichtkegel öffnet sich, Effekt startet
  unhide: 4900,  // Token wird sichtbar
  lightUp: 6400, // Karte wird wieder hell
  end: 7400
};

export const newEffect = (label = "Neuer Effekt", file = "", scale = 2) =>
  ({ id: foundry.utils.randomID(), label, file, scale });

export const newPhase = (n) =>
  ({ id: foundry.utils.randomID(), name: `Phase ${n}`, effects: [], banner: true, sound: "", marker: null });

export function defaultConfig() {
  const boom = newEffect("Explosion", "jb2a.explosion.01.orange", 3);
  return {
    name: "",
    epithet: "",
    imageSource: "token",          // token | actor | custom
    customImage: "",
    color: "#c0392b",
    stripSound: "sounds/drums.wav",
    arrivalEffect: boom.id,        // ID aus der Effekt-Bibliothek
    bar: { percent: "", hp: "", markers: "", colorByHP: "" }, // "" = global, "on", "off"
    effects: [boom],
    phases: []
  };
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
