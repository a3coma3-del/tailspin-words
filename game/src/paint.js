// The canvas and the drawing primitives every screen shares: the fixed 1280x800 table scaled to
// fit the window, panels and chips with soft rounded corners, text in any weight and colour, the
// tail ring, buttons, and a cached label helper so a frame allocates little. No screen logic here.
import { FONT, FONT_MONO, PALETTE, VIEW } from './config.js';

export const UI = {
  pad: 36,
  radius: 14,
  buttonHeight: 46,
};

/**
 * Create the drawing surface for `canvas`. `draw(scene)` paints one frame; `toLogical(x, y)` turns
 * a pointer position in CSS pixels into table coordinates; `hit(rect, point)` tests a rectangle.
 */
export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fontCache = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  /** A font string, cached per weight/size/family. */
  function font(size, weight = 400, mono = false) {
    const key = `${weight}:${size}:${mono ? 1 : 0}`;
    let value = fontCache.get(key);
    if (value === undefined) {
      value = `${weight} ${size}px ${mono ? FONT_MONO : FONT}`;
      fontCache.set(key, value);
    }
    return value;
  }

  function text(value, x, y, { size = 20, weight = 400, color = PALETTE.ink, align = 'left', baseline = 'alphabetic', mono = false, maxWidth } = {}) {
    ctx.font = font(size, weight, mono);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (maxWidth === undefined) ctx.fillText(value, x, y);
    else ctx.fillText(value, x, y, maxWidth);
  }

  function measure(value, size = 20, weight = 400, mono = false) {
    ctx.font = font(size, weight, mono);
    return ctx.measureText(value).width;
  }

  function roundRect(x, y, w, h, r = UI.radius) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function panel(x, y, w, h, { fill = PALETTE.panel, edge = PALETTE.edge, line = 1.5, radius = UI.radius } = {}) {
    roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line > 0) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  }

  /** A horizontal rule with the given opacity. */
  function rule(x, y, w, color = PALETTE.edge, line = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, line);
  }

  /** A centred circle with a letter in it (the tail ring and the round pips). */
  function ring(cx, cy, radius, letter, { color = PALETTE.violet, ink = PALETTE.ink, size = 44, weight = 700, fill = PALETTE.panelHi } = {}) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
    text(letter.toUpperCase(), cx, cy + size * 0.34, { size, weight, color: ink, align: 'center' });
  }

  /** A button rectangle; `hot` draws the hover or focus state. Returns its rect for hit-testing. */
  function button(x, y, w, label, { hot = false, accent = PALETTE.player, size = 18 } = {}) {
    const h = UI.buttonHeight;
    roundRect(x, y, w, h, 10);
    ctx.fillStyle = hot ? accent : PALETTE.panelHi;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hot ? accent : PALETTE.edge;
    ctx.stroke();
    text(label, x + w / 2, y + h / 2 + 1, { size, weight: 600, color: hot ? PALETTE.playerInk : PALETTE.ink, align: 'center', baseline: 'middle' });
    return { x, y, w, h };
  }

  function hit(rect, point) {
    return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function toLogical(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    return {
      x: ((clientX * ratio) - view.x) / view.scale,
      y: ((clientY * ratio) - view.y) / view.scale,
    };
  }

  /** Begin a frame: paint the backdrop across the whole canvas and set the table transform. */
  function begin() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  /** The table's own backdrop: a deep night field with a faint gradient and star specks. */
  function backdrop(time = 0) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, PALETTE.backdrop2);
    gradient.addColorStop(0.55, PALETTE.backdrop);
    gradient.addColorStop(1, '#05080f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A slow constellation: fixed specks, a few of them drifting. Deterministic from the clock.
    ctx.fillStyle = 'rgba(180, 205, 255, 0.16)';
    for (let index = 0; index < 46; index += 1) {
      const x = (index * 197 + 61) % VIEW.width;
      const y = (index * 311 + 47) % (VIEW.height - 120);
      const twinkle = 0.5 + 0.5 * Math.sin(time * 0.6 + index);
      ctx.globalAlpha = 0.25 + twinkle * 0.5;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  resize();
  window.addEventListener('resize', resize);
  return { canvas, ctx, view, resize, begin, backdrop, font, text, measure, roundRect, panel, rule, ring, button, hit, toLogical };
}

/** A canvas that scales with the window but keeps the table's aspect ratio. */
export function fitCanvas(canvas) {
  function fit() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
  }
  fit();
  window.addEventListener('resize', fit);
  return fit;
}
