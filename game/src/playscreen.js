// The play screen's top-level painter: the shared HUD, the flight log, the composer where the player
// types, and the feedback line that says what the last word scored or why it was refused. Every
// value it reads comes from a view-model main.js builds each frame, so the same painter draws a
// staged screenshot scene as easily as a live round.
import { PALETTE } from './config.js';
import { drawHud } from './hud.js';
import { drawFlight, drawFlightCaption } from './flightlog.js';

const COMPOSER = { x: 120, y: 610, w: 700, h: 86 };
const LEDGER = { x: 856, y: 610, w: 304, h: 86 };
/** The controls line sits in the gap between the composer and the feedback bar. */
const HINT_Y = 718;

/** The player's input line: the letters so far, a caret, and the points it would score. */
function composer(painter, view) {
  const { ctx, text, panel, roundRect } = painter;
  const { x, y, w, h } = COMPOSER;
  const active = view.turn === 'player';
  panel(x, y, w, h, { fill: PALETTE.panel, edge: active ? PALETTE.edgeHi : PALETTE.edge, line: active ? 2 : 1.5 });

  const typed = view.typed;
  const caretOn = active && Math.floor(view.time * 2) % 2 === 0;
  if (typed.length === 0) {
    text('Type a word that starts with', x + 24, y + 44, { size: 24, weight: 600, color: PALETTE.inkFaint });
    text(view.tail.toUpperCase(), x + 24 + painter.measure('Type a word that starts with', 24, 600) + 12, y + 45, { size: 30, weight: 800, color: PALETTE.violet, mono: true });
    if (caretOn) {
      ctx.fillStyle = PALETTE.player;
      ctx.fillRect(x + 24, y + 22, 3, 30);
    }
  } else {
    text(typed.toUpperCase(), x + 24, y + 50, { size: 34, weight: 700, color: PALETTE.ink, mono: true, baseline: 'alphabetic' });
    const typedWidth = painter.measure(typed.toUpperCase(), 34, 700, true);
    if (caretOn) {
      ctx.fillStyle = PALETTE.player;
      ctx.fillRect(x + 26 + typedWidth, y + 18, 3, 34);
    }
  }

  // The live score of what is typed, when it is a legal word.
  if (view.preview !== null) {
    const label = `= ${view.preview.points}`;
    const labelWidth = painter.measure(label, 30, 800, true);
    roundRect(x + w - labelWidth - 44, y + 15, labelWidth + 28, 44, 10);
    ctx.fillStyle = view.preview.hard ? PALETTE.goldDeep : PALETTE.playerDeep;
    ctx.fill();
    text(label, x + w - 30, y + 45, { size: 30, weight: 800, color: view.preview.hard ? PALETTE.gold : PALETTE.player, align: 'right', mono: true });
  }

  // Under the field: the controls this screen offers.
  text('ENTER to fly it   ·   BACKSPACE to trim   ·   TAB to bail (costs 3)   ·   ESC for the menu', x + 2, HINT_Y, { size: 13, color: PALETTE.inkFaint });
}

/**
 * The tail ledger: the eight hard letters, and for each one how many words this bird has left to
 * answer it with. A letter at 0 is a strand waiting to happen, so it is lit in gold.
 */
function ledger(painter, view) {
  const { ctx, text, panel } = painter;
  const { x, y, w } = LEDGER;
  panel(x, y, w, LEDGER.h, { fill: PALETTE.panel, edge: PALETTE.edge });  text('TAIL LEDGER', x + 14, y + 19, { size: 12, weight: 700, color: PALETTE.inkFaint });
  text(`answers ${view.bird} has`, x + w - 14, y + 19, { size: 12, weight: 700, color: PALETTE.inkFaint, align: 'right' });

  // Eight hard letters in two columns of four; the bar is how many answers the bird still has, and
  // the current tail is ringed. Zero answers is the twist: play it and the bird is stranded.
  const letters = view.ledger;
  const colW = (w - 24) / 2;
  const barW = colW - 62;
  for (let index = 0; index < letters.length; index += 1) {
    const column = Math.floor(index / 4);
    const row = index % 4;
    const lx = x + 14 + column * colW;
    const rowY = y + 32 + row * 13;
    const entry = letters[index];
    const current = entry.letter === view.tail;
    const zero = entry.count === 0;
    const ink = zero ? PALETTE.gold : current ? PALETTE.violet : PALETTE.inkDim;
    text(entry.letter.toUpperCase(), lx, rowY + 9, { size: 11, weight: 700, color: ink, mono: true });
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(lx + 14, rowY + 4, barW, 5);
    ctx.fillStyle = current ? PALETTE.violet : zero ? PALETTE.gold : 'rgba(181,140,242,0.45)';
    ctx.fillRect(lx + 14, rowY + 4, Math.max(0.04, entry.share) * barW, 5);
    text(String(entry.count), lx + colW - 6, rowY + 9, { size: 11, weight: zero ? 800 : 600, color: ink, align: 'right', mono: true });
  }
}

/** The feedback line: what the last word scored, or why the last one was refused. */
export function drawFeedback(painter, view) {
  const { text, roundRect, ctx } = painter;
  const x = 120;
  const y = 728;
  const w = 1040;
  const h = 52;
  const feedback = view.feedback;
  let fill = 'rgba(255,255,255,0.03)';
  let edge = PALETTE.edge;
  let color = PALETTE.inkDim;
  if (feedback !== null) {
    if (feedback.tone === 'good') {
      fill = 'rgba(134, 232, 143, 0.08)';
      edge = 'rgba(134, 232, 143, 0.45)';
      color = PALETTE.good;
    } else if (feedback.tone === 'bad') {
      fill = 'rgba(255, 98, 117, 0.09)';
      edge = 'rgba(255, 98, 117, 0.45)';
      color = PALETTE.danger;
    } else if (feedback.tone === 'gold') {
      fill = 'rgba(243, 194, 79, 0.10)';
      edge = 'rgba(243, 194, 79, 0.5)';
      color = PALETTE.gold;
    }
  }
  roundRect(x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (feedback === null) {
    text('A word is a bridge: its first letter must be the last letter of the word before it.', x + 20, y + 32, { size: 16, color: PALETTE.inkFaint });
    return;
  }  // The mark, then the message.
  const mark = feedback.tone === 'bad' ? '✕' : feedback.tone === 'good' ? '✓' : '★';
  text(mark, x + 22, y + 35, { size: 22, weight: 800, color });
  text(feedback.message, x + 52, y + 33, { size: 16, weight: 600, color });
  if (feedback.detail) text(feedback.detail, x + w - 20, y + 33, { size: 14, color: PALETTE.inkDim, align: 'right' });
}

/** Paint a whole play frame from a view-model. */
export function drawPlay(painter, view) {
  painter.begin();
  painter.backdrop(view.time);
  drawHud(painter, view);
  drawFlightCaption(painter, view);
  drawFlight(painter, view);
  composer(painter, view);
  ledger(painter, view);
  drawFeedback(painter, view);
  return { buttons: [], cards: [] };
}