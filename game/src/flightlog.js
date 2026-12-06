// The flight log: the chain of words played this round, oldest at the top, newest at the bottom,
// with the join between neighbouring words picked out: the first letter of each word is coloured
// as the tail it answered, and its last letter is boxed as the tail it leaves. It scrolls to the
// newest word and, while the bird thinks, shows its thinking line at the bottom.
import { PALETTE } from './config.js';

/** The panel the log sits in. */
export const LOG_BOX = { x: 120, y: 268, w: 1040, h: 330 };
const ROW = 30;
const HEAD = 12;
const FOOT = 8;
const NUMBER = 40;

function whoColor(who) {
  if (who === 'player') return PALETTE.player;
  if (who === 'bird' || who === 'ai') return PALETTE.ai;
  return PALETTE.inkFaint;
}

function whoName(who, bird) {
  if (who === 'player') return 'you';
  if (who === 'bird' || who === 'ai') return bird;
  return 'launch';
}

/**
 * Draw the flight for a view-model: `entries` is the list (oldest first, each {word, who, points,
 * parts}), `bird` the bird's name, `thinking` a line to show while it waits (or null).
 */
export function drawFlight(painter, view) {
  const { ctx, text, panel, roundRect } = painter;
  const { x, y, w, h } = LOG_BOX;
  panel(x, y, w, h, { fill: 'rgba(12, 19, 34, 0.86)', edge: PALETTE.edge });

  const entries = view.entries;
  const room = Math.floor((h - HEAD - FOOT) / ROW);
  const first = Math.max(0, entries.length - room);
  const shown = entries.slice(first);

  let rowY = y + HEAD + 10;
  for (let index = 0; index < shown.length; index += 1) {
    const entry = shown[index];
    const turn = first + index + 1;
    const isNewest = index === shown.length - 1;
    if (isNewest) {
      roundRect(x + 8, rowY - 4, w - 16, ROW + 2, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
    }
    // Turn number, faint.
    text(String(turn), x + 26, rowY + 18, { size: 13, color: PALETTE.inkFaint, align: 'right', mono: true });

    // The word. Its first letter is the tail it answered; its last letter is the new tail.
    const wordX = x + NUMBER + 10;
    const word = entry.word;
    const firstLetter = word[0];
    const rest = word.slice(1, -1);
    const lastLetter = word[word.length - 1];
    ctx.font = painter.font(22, 600, true);
    const firstWidth = ctx.measureText(firstLetter).width;
    const restWidth = ctx.measureText(rest).width;
    const lastWidth = ctx.measureText(lastLetter).width;
    const base = rowY + 20;
    text(firstLetter, wordX, base, { size: 22, weight: 600, color: PALETTE.violet, mono: true });
    text(rest, wordX + firstWidth, base, { size: 22, weight: 600, color: PALETTE.ink, mono: true });
    text(lastLetter, wordX + firstWidth + restWidth, base, { size: 22, weight: 800, color: PALETTE.gold, mono: true });
    // Box the last letter as the tail.
    const boxX = wordX + firstWidth + restWidth;
    roundRect(boxX - 3, rowY + 1, lastWidth + 6, 24, 5);
    ctx.strokeStyle = 'rgba(243, 194, 79, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // The points and their parts.
    const afterWord = boxX + lastWidth + 14;
    if (entry.points > 0) {
      text(`+${entry.points}`, afterWord, base, { size: 18, weight: 700, color: PALETTE.player, mono: true });
      if (entry.parts && entry.parts.length > 1) {
        const detail = entry.parts.map((part) => `${part.label} ${part.points}`).join('  ·  ');
        text(detail, afterWord + 52, base, { size: 13, color: PALETTE.inkFaint });
      }
    }
    // Who played it, right aligned.
    text(whoName(entry.who, view.bird), x + w - 24, base, { size: 14, weight: 600, color: whoColor(entry.who), align: 'right' });
    rowY += ROW;
  }

  // While the bird thinks (or the round is opening), a live line at the bottom of the panel.
  if (view.thinking) {
    const pulse = 0.55 + 0.45 * Math.sin(view.time * 6);
    ctx.globalAlpha = pulse;
    text(view.thinking, x + 26, y + h - 14, { size: 15, weight: 600, color: PALETTE.ai });
    ctx.globalAlpha = 1;
  }
  if (view.footnote) {
    text(view.footnote, x + w - 24, y + h - 14, { size: 13, color: PALETTE.inkFaint, align: 'right' });
  }
}

/** The caption above the log panel, naming the flight and its size. */
export function drawFlightCaption(painter, view) {
  painter.text('THE FLIGHT', LOG_BOX.x + 2, LOG_BOX.y - 12, { size: 12, weight: 700, color: PALETTE.inkFaint });
  painter.text(`${view.entries.length} words  ·  tail ${view.tail.toUpperCase()}`, LOG_BOX.x + LOG_BOX.w - 2, LOG_BOX.y - 12, { size: 12, weight: 700, color: PALETTE.violet, align: 'right' });
}
