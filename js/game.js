import { GAME_SETTINGS } from "./config.js";
import { GameLoop } from "./game-loop.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const LEVEL_DURATION_SECONDS = 30;

export class Game {
  constructor(canvas, settings = GAME_SETTINGS) {
    this.canvas = canvas;
    this.settings = settings;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to initialize the 2D canvas context.");
    }

    this.elapsedSeconds = 0;
    this.reducedMotion = false;
    this.keys = new Set();
    this.voyage = this.createVoyageState();
    this.onStateChange = () => {};
    this.loop = new GameLoop({
      update: (deltaSeconds) => this.update(deltaSeconds),
      render: () => this.render(),
      maxDeltaSeconds: settings.maxDeltaSeconds,
    });
    this.handleResize = this.resizeCanvas.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.clearKeys = this.clearKeys.bind(this);
  }

  start() {
    this.resizeCanvas();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clearKeys);
    this.loop.start();
  }

  stop() {
    this.loop.stop();
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.clearKeys);
  }

  resizeCanvas() {
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      this.settings.maxPixelRatio,
    );

    this.canvas.width = Math.round(this.settings.width * pixelRatio);
    this.canvas.height = Math.round(this.settings.height * pixelRatio);
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  update(deltaSeconds) {
    if (!this.reducedMotion) {
      this.elapsedSeconds += deltaSeconds;
    }

    if (!this.voyage.active || this.voyage.paused || this.voyage.finished) {
      return;
    }

    const state = this.voyage;
    state.elapsedSeconds += deltaSeconds;

    const current =
      Math.sin(state.elapsedSeconds * 0.82) * 0.38
      + Math.sin(state.elapsedSeconds * 1.61 + 0.7) * 0.2;
    const steering = this.getSteeringInput();
    const targetRoll = clamp(current - steering * 0.58, -1, 1);
    const response = 1 - Math.exp(-deltaSeconds * 2.7);
    state.roll += (targetRoll - state.roll) * response;
    state.stability = Math.round(clamp(100 - Math.abs(state.roll) * 120, 0, 100));

    if (state.stability < 42) {
      state.health = Math.max(0, state.health - (42 - state.stability) * 0.07 * deltaSeconds);
    } else if (state.stability > 78) {
      state.health = Math.min(100, state.health + 0.65 * deltaSeconds);
    }

    state.score += deltaSeconds * (8 + state.stability * 0.35);
    state.level = Math.floor(state.elapsedSeconds / LEVEL_DURATION_SECONDS) + 1;
    state.levelProgress = (state.elapsedSeconds % LEVEL_DURATION_SECONDS) / LEVEL_DURATION_SECONDS;

    if (state.health === 0) {
      state.paused = true;
      state.finished = true;
      this.clearKeys();
    }

    this.publishState();
  }

  render() {
    const { width, height } = this.settings;
    const context = this.context;
    const time = this.elapsedSeconds;

    context.clearRect(0, 0, width, height);
    const ocean = context.createLinearGradient(0, 0, 0, height);
    ocean.addColorStop(0, "#287c83");
    ocean.addColorStop(0.35, "#135363");
    ocean.addColorStop(1, "#061927");
    context.fillStyle = ocean;
    context.fillRect(0, 0, width, height);

    this.drawLightRays(time);
    this.drawSeaFloor();
    this.drawShip();
    this.drawCoral(time);
    this.drawParticles(time);
  }

  setReducedMotion(reducedMotion) {
    this.reducedMotion = reducedMotion;
  }

  startVoyage() {
    this.voyage = this.createVoyageState();
    this.voyage.active = true;
    this.publishState();
  }

  pauseVoyage() {
    if (!this.voyage.active || this.voyage.paused || this.voyage.finished) return;

    this.voyage.paused = true;
    this.clearKeys();
    this.publishState();
  }

  resumeVoyage() {
    if (!this.voyage.active || !this.voyage.paused || this.voyage.finished) return;

    this.voyage.paused = false;
    this.publishState();
  }

  endVoyage() {
    this.voyage.active = false;
    this.voyage.paused = false;
    this.clearKeys();
    this.publishState();
  }

  getState() {
    return { ...this.voyage };
  }

  createVoyageState() {
    return {
      active: false,
      paused: false,
      finished: false,
      elapsedSeconds: 0,
      health: 100,
      stability: 100,
      roll: 0,
      score: 0,
      level: 1,
      levelProgress: 0,
    };
  }

  getSteeringInput() {
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA");
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD");
    return Number(right) - Number(left);
  }

  handleKeyDown(event) {
    if (!this.voyage.active || this.voyage.paused || this.voyage.finished) return;
    if (!["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(event.code)) return;

    event.preventDefault();
    this.keys.add(event.code);
  }

  handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  clearKeys() {
    this.keys.clear();
  }

  publishState() {
    this.onStateChange(this.getState());
  }

  drawLightRays(time) {
    const context = this.context;
    context.save();
    context.globalCompositeOperation = "screen";

    for (let index = 0; index < 5; index += 1) {
      const drift = this.reducedMotion ? 0 : Math.sin(time * 0.22 + index) * 22;
      const x = 340 + index * 138 + drift;
      const ray = context.createLinearGradient(x, 0, x + 72, 420);
      ray.addColorStop(0, "rgb(211 229 174 / 13%)");
      ray.addColorStop(1, "rgb(173 218 192 / 0%)");
      context.fillStyle = ray;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + 54, 0);
      context.lineTo(x + 225, 430);
      context.lineTo(x + 88, 430);
      context.closePath();
      context.fill();
    }

    context.restore();
  }

  drawSeaFloor() {
    const context = this.context;
    const floor = context.createLinearGradient(0, 436, 0, 540);
    floor.addColorStop(0, "#102e32");
    floor.addColorStop(1, "#071720");
    context.fillStyle = floor;
    context.beginPath();
    context.moveTo(0, 477);
    context.bezierCurveTo(180, 445, 295, 501, 470, 479);
    context.bezierCurveTo(650, 453, 790, 499, 960, 461);
    context.lineTo(960, 540);
    context.lineTo(0, 540);
    context.closePath();
    context.fill();

    context.fillStyle = "rgb(3 14 19 / 38%)";
    context.beginPath();
    context.ellipse(655, 445, 230, 15, -0.02, 0, Math.PI * 2);
    context.fill();
  }

  drawShip() {
    const context = this.context;
    context.save();
    context.translate(655, 343);
    context.rotate(this.voyage.active ? this.voyage.roll * 0.13 : 0);
    context.fillStyle = "#071922";
    context.strokeStyle = "#071922";
    context.lineWidth = 5;

    context.beginPath();
    context.moveTo(-162, 34);
    context.lineTo(149, 34);
    context.lineTo(112, 78);
    context.lineTo(-116, 78);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(-113, 24);
    context.lineTo(-104, -5);
    context.lineTo(107, -5);
    context.lineTo(139, 24);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(-37, -2);
    context.lineTo(-37, -126);
    context.moveTo(35, -3);
    context.lineTo(35, -165);
    context.moveTo(92, -4);
    context.lineTo(92, -105);
    context.stroke();

    context.fillStyle = "#102a32";
    context.beginPath();
    context.moveTo(-32, -119);
    context.lineTo(-100, -23);
    context.lineTo(-32, -23);
    context.closePath();
    context.fill();

    context.fillStyle = "#0c222c";
    context.beginPath();
    context.moveTo(-29, -157);
    context.lineTo(27, -43);
    context.lineTo(-29, -43);
    context.closePath();
    context.fill();

    context.fillStyle = "#102a32";
    context.beginPath();
    context.moveTo(42, -154);
    context.lineTo(86, -31);
    context.lineTo(42, -31);
    context.closePath();
    context.fill();

    context.fillStyle = "#bb8b4d";
    context.fillRect(-21, -22, 7, 7);
    context.fillRect(14, -22, 7, 7);
    context.fillRect(48, -22, 7, 7);
    context.restore();
  }

  drawCoral(time) {
    const context = this.context;
    const sway = this.reducedMotion ? 0 : Math.sin(time * 0.7) * 3;
    context.lineCap = "round";

    for (const [originX, originY, color, size] of [
      [75, 491, "#bd795d", 1],
      [890, 481, "#c78762", -1],
      [165, 503, "#6e9a80", -1],
      [827, 501, "#729b83", 1],
    ]) {
      context.strokeStyle = color;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(originX, originY);
      context.quadraticCurveTo(originX + sway * size, originY - 30, originX + 8 * size, originY - 52);
      context.moveTo(originX, originY - 17);
      context.quadraticCurveTo(originX - 14 * size + sway, originY - 26, originX - 14 * size, originY - 36);
      context.moveTo(originX + 2, originY - 22);
      context.quadraticCurveTo(originX + 17 * size + sway, originY - 30, originX + 18 * size, originY - 43);
      context.stroke();
    }
  }

  drawParticles(time) {
    const context = this.context;
    context.save();
    for (let index = 0; index < 34; index += 1) {
      const x = (index * 173 + 61) % this.settings.width;
      const baseY = (index * 97 + 38) % this.settings.height;
      const drift = this.reducedMotion ? 0 : Math.sin(time * 0.5 + index) * 9;
      const rise = (time * (8 + index % 8)) % this.settings.height;
      const y = (baseY - rise + this.settings.height) % this.settings.height;
      const radius = 0.7 + (index % 4) * 0.45;
      context.fillStyle = `rgb(213 233 218 / ${0.12 + (index % 3) * 0.08})`;
      context.beginPath();
      context.arc(x + drift, y, radius, 0, Math.PI * 2);
      context.fill();
    }

    for (let index = 0; index < 11; index += 1) {
      const x = (index * 101 + 138) % this.settings.width;
      const y = this.settings.height - ((time * (13 + index % 5) + index * 67) % this.settings.height);
      const radius = 2 + (index % 3);
      context.strokeStyle = "rgb(194 227 216 / 27%)";
      context.lineWidth = 1;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }
}
