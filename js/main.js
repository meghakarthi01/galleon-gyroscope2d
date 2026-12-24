import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");
const status = document.querySelector("#game-status");
const mainMenu = document.querySelector("#main-menu");
const voyageScreen = document.querySelector("#voyage-screen");
const instructionsDialog = document.querySelector("#instructions-dialog");
const settingsDialog = document.querySelector("#settings-dialog");
const exitDialog = document.querySelector("#exit-dialog");
const reducedMotionControl = document.querySelector("#reduced-motion");
const settingsStatus = document.querySelector("#settings-status");
const exitStatus = document.querySelector("#exit-status");
const fullscreenButton = document.querySelector("#fullscreen-button");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element was not found.");
}

const game = new Game(canvas);
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let transitionTimer = null;
let transitionPending = false;

function openDialog(dialog) {
  if (!dialog.open) {
    dialog.showModal();
  }
}

function switchScreen(outgoing, incoming, focusTarget) {
  if (transitionPending) return;

  transitionPending = true;
  outgoing.classList.add("is-leaving");
  incoming.hidden = false;
  incoming.classList.add("is-entering");

  requestAnimationFrame(() => incoming.classList.remove("is-entering"));
  const delay = motionPreference.matches || document.body.classList.contains("reduced-motion")
    ? 0
    : 360;

  window.clearTimeout(transitionTimer);
  transitionTimer = window.setTimeout(() => {
    outgoing.hidden = true;
    outgoing.classList.remove("is-leaving");
    incoming.classList.remove("is-entering");
    focusTarget.focus();
    transitionPending = false;
  }, delay);
}

function updateFullscreenButton() {
  fullscreenButton.textContent = document.fullscreenElement
    ? "Exit fullscreen"
    : "Enter fullscreen";
}

document.querySelector("#play-button").addEventListener("click", () => {
  switchScreen(mainMenu, voyageScreen, document.querySelector("#voyage-title"));
});

document.querySelector("#instructions-button").addEventListener("click", () => {
  openDialog(instructionsDialog);
});

document.querySelector("#settings-button").addEventListener("click", () => {
  openDialog(settingsDialog);
});

document.querySelector("#exit-button").addEventListener("click", () => {
  openDialog(exitDialog);
});

document.querySelector("#return-button").addEventListener("click", () => {
  switchScreen(voyageScreen, mainMenu, document.querySelector("#play-button"));
});

for (const dialog of [instructionsDialog, settingsDialog, exitDialog]) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

reducedMotionControl.checked = motionPreference.matches;
game.setReducedMotion(reducedMotionControl.checked);
document.body.classList.toggle("reduced-motion", reducedMotionControl.checked);

reducedMotionControl.addEventListener("change", () => {
  game.setReducedMotion(reducedMotionControl.checked);
  document.body.classList.toggle("reduced-motion", reducedMotionControl.checked);
});

fullscreenButton.addEventListener("click", async () => {
  settingsStatus.textContent = "";
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.querySelector(".game-stage").requestFullscreen();
    }
  } catch (error) {
    console.error("Unable to change fullscreen mode.", error);
    settingsStatus.textContent = "Fullscreen is unavailable in this browser or page.";
  }
});

document.addEventListener("fullscreenchange", updateFullscreenButton);
updateFullscreenButton();

document.querySelector("#close-tab-button").addEventListener("click", () => {
  exitStatus.textContent = "If this tab stays open, close it with your browser’s tab controls.";
  window.close();
});

try {
  game.start();
} catch (error) {
  console.error("Failed to start Galleon Gyroscope.", error);
  status.textContent = "The game could not start. Please reload the page.";
}
