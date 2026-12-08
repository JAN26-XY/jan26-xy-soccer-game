// Keyboard and mouse state, in canvas coordinates.
// One file, one job: nothing here knows about soccer, only about keys.

import { CONTROLS, VIEW_W, VIEW_H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set(); // edge-triggered, cleared once a frame by endFrame()
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, down: false, clicked: false };
    this.mouseSeen = false; // true once the pointer has moved (aims the shot)
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.down.add(e.code);
      this.pressed.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onBlur = () => {
      this.down.clear();
      this.mouse.down = false;
    };
    this._onMouseMove = (e) => {
      const p = this.toCanvas(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouseSeen = true;
    };
    this._onMouseDown = (e) => {
      if (e.button !== 0) return;
      const p = this.toCanvas(e.clientX, e.clientY);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouseSeen = true;
    };
    this._onMouseUp = () => {
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  toCanvas(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * VIEW_W,
      y: ((clientY - r.top) / r.height) * VIEW_H,
    };
  }

  held(group) {
    return CONTROLS[group].some((c) => this.down.has(c));
  }

  tapped(group) {
    return CONTROLS[group].some((c) => this.pressed.has(c));
  }

  axisX() {
    return (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
  }

  axisY() {
    return (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
