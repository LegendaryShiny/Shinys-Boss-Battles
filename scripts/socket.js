import { SOCKET } from "./constants.js";
import { showStrip } from "./overlay.js";

/** Schickt eine Nachricht an alle anderen Clients UND führt sie lokal aus. */
export function broadcast(msg) {
  game.socket.emit(SOCKET, msg);
  handleMessage(msg);
}

export function handleMessage(msg) {
  if (msg?.type === "reveal") showStrip(msg);
}
