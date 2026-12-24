export class GameLoop {
  constructor({ update, render, maxDeltaSeconds }) {
    this.update = update;
    this.render = render;
    this.maxDeltaSeconds = maxDeltaSeconds;
    this.animationFrameId = null;
    this.lastTimestamp = null;
    this.running = false;
    this.frame = this.frame.bind(this);
  }

  start() {
    if (this.running) return;

    this.running = true;
    this.lastTimestamp = null;
    this.animationFrameId = requestAnimationFrame(this.frame);
  }

  stop() {
    if (!this.running) return;

    this.running = false;
    cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
    this.lastTimestamp = null;
  }

  frame(timestamp) {
    if (!this.running) return;

    const elapsedSeconds = this.lastTimestamp === null
      ? 0
      : (timestamp - this.lastTimestamp) / 1000;
    const deltaSeconds = Math.min(elapsedSeconds, this.maxDeltaSeconds);
    this.lastTimestamp = timestamp;

    this.update(deltaSeconds);
    this.render();
    this.animationFrameId = requestAnimationFrame(this.frame);
  }
}
