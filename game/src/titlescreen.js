// The title card: the game's name, its one-line promise, the three ways to play, the bird you
// would face, and the buttons. It also draws the first-run "how to play" invitation and the record.
import { DIFFICULTY, DIFFICULTIES, PALETTE, VIEW } from './config.js';
import { UI } from './paint.js';
import { drawBird } from './hud.js';

const BUTTON = { w: 250, h: UI.buttonHeight };
const CARD = { w: 330, h: 132, gap: 18 };

/** The wordmark: TAILSPIN over WORDS, with the flight of letters its name promises. */
function wordmark(painter, time) {
  const { ctx, text } = painter;
  const cx = VIEW.width / 2;
  const y = 158;

  // A small arc of birds behind the title.
  for (let index = 0; index < 7; index += 1) {
    const t = index / 7;
    const x = 250 + t * 780;
    const bob = Math.sin(time * 1.4 + index * 0.9) * 7;
    const birdY = y - 44 - Math.sin(t * Math.PI) * 34 + bob;
    ctx.globalAlpha = 0.28 + 0.28 * Math.sin(time * 1.1 + index);
    drawBird(painter, x, birdY, 10, PALETTE.inkDim, index % 2 === 0);
  }
  ctx.globalAlpha = 1;

  text('TAILSPIN', cx, y, { size: 96, weight: 800, color: PALETTE.ink, align: 'center' });
  text('WORDS', cx, y + 54, { size: 34, weight: 700, color: PALETTE.violet, align: 'center' });
  text('A word-chain duel against a bird who has read the dictionary.', cx, y + 96, { size: 19, color: PALETTE.inkDim, align: 'center' });
  text('Each word must start with the last letter of the word before it.', cx, y + 120, { size: 16, weight: 600, color: PALETTE.violet, align: 'center' });
}

/** The three difficulty cards, with the selected one lit. Returns their rects for hit-testing. */
function difficultyCards(painter, selected, time) {
  const { ctx, text, panel, roundRect } = painter;
  const total = DIFFICULTIES.length * CARD.w + (DIFFICULTIES.length - 1) * CARD.gap;
  const startX = (VIEW.width - total) / 2;
  const y = 330;
  const rects = [];
  for (let index = 0; index < DIFFICULTIES.length; index += 1) {
    const key = DIFFICULTIES[index];
    const diff = DIFFICULTY[key];
    const x = startX + index * (CARD.w + CARD.gap);
    const hot = key === selected;
    roundRect(x, y, CARD.w, CARD.h, UI.radius);
    ctx.fillStyle = hot ? PALETTE.panelHi : PALETTE.panel;
    ctx.fill();
    ctx.lineWidth = hot ? 2.5 : 1.5;
    ctx.strokeStyle = hot ? PALETTE.player : PALETTE.edge;
    ctx.stroke();

    drawBird(painter, x + 34, y + 38, 17, hot ? PALETTE.ai : PALETTE.inkFaint, true);
    text(diff.name, x + 60, y + 34, { size: 22, weight: 700, color: hot ? PALETTE.player : PALETTE.ink });
    text(`${diff.bird} ${diff.species}`, x + 60, y + 56, { size: 14, color: PALETTE.inkDim });
    text(diff.tagline, x + 18, y + 84, { size: 14, color: PALETTE.inkDim });
    text(`${diff.clocks} seconds`, x + 18, y + 110, { size: 14, weight: 600, color: hot ? PALETTE.gold : PALETTE.inkFaint });
    rects.push({ x, y, w: CARD.w, h: CARD.h, key });
  }
  text('Choose your bird', VIEW.width / 2, y - 18, { size: 13, weight: 700, color: PALETTE.inkFaint, align: 'center' });
  return rects;
}

/** The two ways to start: deal a launch word, or open the rules. */
function actions(painter, view) {
  const total = BUTTON.w * 2 + 16;
  const x = (VIEW.width - total) / 2;
  const y = 500;
  const start = painter.button(x, y, BUTTON.w, 'SPIN A WORD  ▶', { hot: view.pointerHot === 'start' || view.focus === 'start', accent: PALETTE.player });
  const rules = painter.button(x + BUTTON.w + 16, y, BUTTON.w, 'HOW TO PLAY  ?', { hot: view.pointerHot === 'rules' || view.focus === 'rules', accent: PALETTE.violet });
  return { start, rules };
}

/** The record line made of the numbers the match keeps from visit to visit. */
function recordLine(record) {
  if (record.played === 0) return 'Your first flight. Press ENTER to spin a word.';
  const streak = record.roundsWon === 0 ? '' : `  ·  Rounds won ${record.roundsWon}`;
  return `Flights ${record.played}  ·  Won ${record.matchesWon}${streak}  ·  Best round ${record.bestRound} points`;
}

/** The record line and the controls footer. */
function footer(painter, view) {
  const { text } = painter;
  text(recordLine(view.record), VIEW.width / 2, 596, { size: 15, color: PALETTE.inkDim, align: 'center' });
  text('1 2 3 choose a bird   ·   ENTER spin   ·   H rules   ·   mouse works too', VIEW.width / 2, 640, { size: 13, color: PALETTE.inkFaint, align: 'center' });
  text(`Dictionary: ${view.dictionarySize.toLocaleString('en-US')} words  ·  Tailspin is an original game by one maker`, VIEW.width / 2, 700, { size: 12, color: PALETTE.inkFaint, align: 'center' });
}

/** Paint the title screen. `view` is { selected, focus, pointerHot, record, dictionarySize, time }. */
export function drawTitle(painter, view) {
  painter.begin();
  painter.backdrop(view.time);
  wordmark(painter, view.time);
  const cards = difficultyCards(painter, view.selected, view.time);
  const buttons = actions(painter, view);
  footer(painter, view);
  return { cards, ...buttons };
}
