import { SOCKET } from "./constants.js";
import { runReveal, showStrip } from "./overlay.js";

/** Schickt eine Nachricht an alle anderen Clients UND führt sie lokal aus. */
export function broadcast(msg) {
  game.socket.emit(SOCKET, msg);
  handleMessage(msg);
}

export function handleMessage(msg) {
  switch (msg?.type) {
    case "reveal": return runReveal(msg);
    case "phase": return showStrip({ ...msg, small: true, duration: 2800 });
  }
}
