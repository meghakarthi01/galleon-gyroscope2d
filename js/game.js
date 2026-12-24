import { GAME_SETTINGS } from "./config.js";
import { GameLoop } from "./game-loop.js";

export class Game {
  constructor(canvas, settings = GAME_SETTINGS) {
    this.canvas = canvas;
    this.settings = settings;
    this.context = canvas.getContext("2d");

    if (!this.context) {
      throw new Error("Unable to initialize the 2D canvas context.");
    }

    this.loop = new GameLoop({
      update: (deltaSeconds) => this.update(deltaSeconds),
      render: () => this.render(),
      maxDeltaSeconds: settings.maxDeltaSeconds,
    });
    this.handleResize = this.resizeCanvas.bind(this);
  }

  start() {
    this.resizeCanvas();
    window.addEventListener("resize", this.handleResize);
    this.loop.start();
  }

  stop() {
    this.loop.stop();
    window.removeEventListener("resize", this.handleResize);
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

  update(_deltaSeconds) {
    // Game state updates will be added in a future phase.
  }

  render() {
    const { width, height } = this.settings;
    const context = this.context;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#0b2233";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#e0ad5d";
    context.textAlign = "center";
    context.font = "600 28px system-ui, sans-serif";
    context.fillText(this.settings.title, width / 2, height / 2 - 12);
    context.fillStyle = "#b8c5cc";
    context.font = "16px system-ui, sans-serif";
    context.fillText("Game ready", width / 2, height / 2 + 24);
  }
}
