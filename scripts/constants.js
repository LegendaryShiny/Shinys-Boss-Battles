export const MODULE_ID = "shinys-boss-encounters";
export const SOCKET = `module.${MODULE_ID}`;

/** Optionen der HP-Leiste: global in den Moduleinstellungen, pro Boss überschreibbar. */
export const BAR_KEYS = ["percent", "hp", "colorByHP"];
export const BAR_LABELS = {
  percent: "Prozentwert anzeigen",
  hp: "Genaue HP anzeigen",
  colorByHP: "Farbe nach HP (Grün → Gelb → Rot)"
};
export const barSettingKey = (k) => `bar${k[0].toUpperCase()}${k.slice(1)}`;

/** So lange steht der Reveal-Streifen (ms). Danach erscheint die Leiste. */
export const STRIP_DURATION = 4000;

/** Ab diesen Breiten (px) wird die Leiste kompakter. */
export const COMPACT_WIDTH = 520;
export const TINY_WIDTH = 340;

export function defaultConfig() {
  return {
    name: "",
    epithet: "",
    imageSource: "token",          // token | actor | custom
    customImage: "",
    color: "#c0392b",
    stripSound: "sounds/drums.wav",
    bar: { percent: "", hp: "", colorByHP: "" } // "" = global, "on", "off"
  };
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
