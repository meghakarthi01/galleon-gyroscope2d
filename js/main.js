import { Game } from "./game.js";

const canvas = document.querySelector("#game-canvas");
const status = document.querySelector("#game-status");
const mainMenu = document.querySelector("#main-menu");
const gameplayScreen = document.querySelector("#gameplay-screen");
const pauseDialog = document.querySelector("#pause-dialog");
const pauseTitle = document.querySelector("#pause-title");
const pauseEyebrow = document.querySelector("#pause-eyebrow");
const pauseCaption = document.querySelector("#pause-caption");
const pauseCloseForm = document.querySelector("#pause-close-form");
const resumeButton = document.querySelector("#resume-button");
const instructionsDialog = document.querySelector("#instructions-dialog");
const settingsDialog = document.querySelector("#settings-dialog");
const exitDialog = document.querySelector("#exit-dialog");
const reducedMotionControl = document.querySelector("#reduced-motion");
const settingsStatus = document.querySelector("#settings-status");
const exitStatus = document.querySelector("#exit-status");
const fullscreenButton = document.querySelector("#fullscreen-button");
const pauseButton = document.querySelector("#pause-button");
const hudHealth = document.querySelector("#hud-health");
const healthTrack = document.querySelector(".health-track");
const healthFill = document.querySelector("#health-fill");
const stabilityMeter = document.querySelector("#stability-meter");
const stabilityFill = document.querySelector("#stability-fill");
const stabilityCaption = document.querySelector("#stability-caption");
const counterHint = document.querySelector("#counter-hint");
const hudTimer = document.querySelector("#hud-timer");
const hudScore = document.querySelector("#hud-score");
const hudLevel = document.querySelector("#hud-level");
const levelTrack = document.querySelector(".level-track");
const levelFill = document.querySelector("#level-fill");
const levelProgress = document.querySelector("#level-progress");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas element was not found.");
}

const game = new Game(canvas);
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let transitionTimer = null;
let transitionPending = false;

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function updateMeter(track, fill, value) {
  const boundedValue = Math.max(0, Math.min(100, value));
  fill.style.width = `${boundedValue}%`;
  track.setAttribute("aria-valuenow", Math.round(boundedValue).toString());
}

function updateHud(state) {
  const health = Math.ceil(state.health);
  const progress = Math.floor(state.levelProgress * 100);

  hudHealth.value = health.toString();
  updateMeter(healthTrack, healthFill, state.health);
  healthTrack.classList.toggle("is-critical", health <= 30);

  updateMeter(stabilityMeter, stabilityFill, state.stability);
  stabilityMeter.classList.toggle("is-unstable", state.stability < 42);
  stabilityCaption.textContent = state.stability < 42
    ? "UNSTEADY"
    : state.stability < 72
      ? "SHIFTING"
      : "STEADY";

  if (Math.abs(state.roll) < 0.06) {
    counterHint.textContent = "CENTERED";
  } else {
    const direction = state.roll > 0 ? "RIGHT" : "LEFT";
    const key = state.roll > 0 ? "D / →" : "A / ←";
    counterHint.textContent = `COUNTER ${direction} · ${key}`;
  }

  hudTimer.value = formatTime(state.elapsedSeconds);
  hudScore.value = Math.floor(state.score).toLocaleString();
  hudLevel.value = state.level.toString().padStart(2, "0");
  levelProgress.value = progress.toString();
  updateMeter(levelTrack, levelFill, progress);

  if (state.finished) {
    pauseEyebrow.textContent = "THE SEA HAS TAKEN ITS TOLL";
    pauseTitle.textContent = "Voyage Over";
    pauseCaption.textContent = "Your hull gave way in the heavy current. Take the helm and try again.";
    resumeButton.hidden = true;
    pauseCloseForm.hidden = true;
    if (!pauseDialog.open) pauseDialog.showModal();
  } else {
    pauseEyebrow.textContent = "A MOMENT TO BREATHE";
    pauseTitle.textContent = "Voyage Paused";
    pauseCaption.textContent = "The sea can wait, Captain. Your progress is safe.";
    resumeButton.hidden = false;
    pauseCloseForm.hidden = false;
  }
}

game.onStateChange = updateHud;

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
  game.startVoyage();
  switchScreen(mainMenu, gameplayScreen, pauseButton);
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

pauseButton.addEventListener("click", () => {
  game.pauseVoyage();
  openDialog(pauseDialog);
});

resumeButton.addEventListener("click", () => {
  game.resumeVoyage();
  pauseDialog.close();
});

document.querySelector("#restart-button").addEventListener("click", () => {
  game.startVoyage();
  pauseDialog.close();
});

document.querySelector("#pause-menu-button").addEventListener("click", () => {
  game.endVoyage();
  pauseDialog.close();
  switchScreen(gameplayScreen, mainMenu, document.querySelector("#play-button"));
});

pauseDialog.addEventListener("close", () => {
  const state = game.getState();
  if (state.paused && !state.finished) {
    game.resumeVoyage();
  }
  if (!state.finished && !gameplayScreen.hidden) {
    pauseButton.focus();
  }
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
