import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");
const status = document.querySelector("#game-status");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element was not found.");
}

try {
  new Game(canvas).start();
} catch (error) {
  console.error("Failed to start Galleon Gyroscope.", error);
  status.textContent = "The game could not start. Please reload the page.";
}
