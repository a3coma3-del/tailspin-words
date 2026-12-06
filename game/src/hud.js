// The head-up display shared by the play screen: the two score cards with their birds and round
// pips, the clock, and the tail ring that names the letter the next word must start with. It reads
// a view-model main.js builds, never the round directly, so a screenshot scene can fake one.
import { MATCH, PALETTE, VIEW } from './config.js';
import { UI } from './paint.js';

const CARD = { width: 372, height: 108, top: 22 };
const CLOCK = { width: 236, height: 108, top: 22 };
const BIRD = 46;

/** A circular gauge: fraction of the clock left, coloured from calm to danger. */
export function clockColor(fraction) {
  if (fraction > 0.55) return PALETTE.good;
  if (fraction > 0.28) return PALETTE.gold;
  return PALETTE.danger;
}

/** Draw one player's card: the bird badge, name, score, and the pips of rounds won. */
function card(painter, side, view) {
  const { text, panel, ctx } = painter;
  const x = side === 'player' ? UI.pad : VIEW.width - UI.pad - CARD.width;
  const y = CARD.top;
  const accent = side === 'player' ? PALETTE.player : PALETTE.ai;
  const soft = side === 'player' ? 'rgba(92,230,193,0.12)' : 'rgba(255,155,106,0.12)';
  const active = view.turn === side;
  panel(x, y, CARD.width, CARD.height, { fill: active ? PALETTE.panelHi : PALETTE.panel, edge: active ? accent : PALETTE.edge, line: active ? 2.5 : 1.5 });

  // The bird badge: a circle with a stylised bird (a wing and a beak), in the side's colour.
  const cx = x + 40 + BIRD / 2;
  const cy = y + CARD.height / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, BIRD / 2, 0, Math.PI * 2);
  ctx.fillStyle = soft;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  drawBird(painter, cx, cy, BIRD * 0.46, accent, side === 'player');

  const nameX = cx + BIRD / 2 + 14;
  const name = side === 'player' ? 'YOU' : view.bird.toUpperCase();
  const species = side === 'player' ? 'The player' : view.species;
  text(name, nameX, y + 34, { size: 22, weight: 700, color: accent });
  text(species, nameX, y + 56, { size: 15, color: PALETTE.inkDim });

  // Round pips: one per round, filled for the rounds this side has won.
  const pipY = y + 78;
  for (let index = 0; index < MATCH.rounds; index += 1) {
    const px = nameX + 4 + index * 22;
    ctx.beginPath();
    ctx.arc(px, pipY, 7, 0, Math.PI * 2);
    ctx.fillStyle = index < view.wins[side] ? accent : 'rgba(255,255,255,0.10)';
    ctx.fill();
    if (index >= view.wins[side]) {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = PALETTE.edgeHi;
      ctx.stroke();
    }
  }

  // Score, right aligned, with the target under it.
  text(String(view.score[side]), x + CARD.width - 22, y + 64, { size: 46, weight: 800, color: PALETTE.ink, align: 'right', mono: true });
  text(`/ ${MATCH.target}`, x + CARD.width - 22, y + 88, { size: 15, color: PALETTE.inkFaint, align: 'right' });
}

/** A small bird mark: body, wing, beak, eye. `flip` faces it the other way. */
export function drawBird(painter, cx, cy, size, color, flip = false) {
  const { ctx } = painter;
  const dir = flip ? -1 : 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir, 1);
  // body
  ctx.beginPath();
  ctx.ellipse(0, 2, size * 0.72, size * 0.56, -0.18, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  // head
  ctx.beginPath();
  ctx.arc(size * 0.6, -size * 0.34, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.beginPath();
  ctx.moveTo(size * 0.9, -size * 0.38);
  ctx.lineTo(size * 1.36, -size * 0.24);
  ctx.lineTo(size * 0.9, -size * 0.12);
  ctx.closePath();
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  // wing
  ctx.beginPath();
  ctx.ellipse(-size * 0.18, size * 0.06, size * 0.44, size * 0.28, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fill();
  // eye
  ctx.beginPath();
  ctx.arc(size * 0.68, -size * 0.4, size * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fill();
  // tail feathers
  ctx.beginPath();
  ctx.moveTo(-size * 0.66, size * 0.1);
  ctx.lineTo(-size * 1.16, -size * 0.1);
  ctx.lineTo(-size * 1.06, size * 0.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** The clock: a ring gauge, the seconds, and a label for whose clock it is. */
function clock(painter, view) {
  const { ctx, text, panel } = painter;
  const w = CLOCK.width;
  const x = VIEW.width / 2 - w / 2;
  const y = CLOCK.top;
  panel(x, y, w, CLOCK.height, { fill: PALETTE.panel, edge: PALETTE.edge });
  const fraction = view.clockMax > 0 ? view.clock / view.clockMax : 0;
  const color = clockColor(fraction);
  const cx = x + 54;
  const cy = y + CLOCK.height / 2;
  const radius = 34;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = PALETTE.rail;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fraction);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.lineCap = 'butt';
  text(String(Math.ceil(view.clock)), cx, cy + 8, { size: 24, weight: 700, color, align: 'center', mono: true });

  const label = view.turn === 'bird' ? `${view.bird} is thinking` : view.turn === 'player' ? 'Your clock' : 'Round over';
  text(label, x + 100, y + 46, { size: 16, weight: 600, color: PALETTE.inkDim });
  text('SECONDS', x + 100, y + 70, { size: 13, weight: 600, color: PALETTE.inkFaint });
}

/** The tail ring: the letter the next word must start with, with a prompt under it. */
function tail(painter, view) {
  const cx = VIEW.width / 2;
  const cy = CARD.top + CARD.height + 74;
  const { ctx, text } = painter;
  // A soft glow behind the ring.
  const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 92);
  glow.addColorStop(0, 'rgba(181, 140, 242, 0.30)');
  glow.addColorStop(1, 'rgba(181, 140, 242, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 100, cy - 100, 200, 200);
  painter.ring(cx, cy, 58, view.tail, { color: PALETTE.violet, size: 56, fill: '#1a1533' });
  text('TAIL', cx - 92, cy - 62, { size: 12, weight: 700, color: PALETTE.violet, align: 'right' });
  text(view.prompt, cx + 92, cy - 4, { size: 18, weight: 600, color: PALETTE.inkDim });
  text(view.promptSub, cx + 92, cy + 20, { size: 14, color: PALETTE.inkFaint });
  return { cx, cy };
}

/** Paint the whole HUD for a view-model. Returns the tail-ring centre for other layers. */
export function drawHud(painter, view) {
  card(painter, 'player', view);
  card(painter, 'bird', view);
  clock(painter, view);
  return tail(painter, view);
}
