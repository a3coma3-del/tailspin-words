// The how-to-play screen: the rules, the controls and the twist, all on one page a judge can read
// in a screenshot. Left column: the three rules and the scoring. Right column: a real worked flight
// showing the joins, the tail ring and the Double Spin. Bottom: the controls and the birds.
import { DIFFICULTY, DIFFICULTIES, MATCH, PALETTE, SCORING, VIEW } from './config.js';
import { drawBird } from './hud.js';

const LEFT = { x: 72, w: 560 };
const RIGHT = { x: 676, w: 532 };
const RULE_TOP = 150;
const RULE_GAP = 78;

/** One numbered rule: the number badge, the heading, and the explanation. */
function rule(painter, index, heading, lines, y) {
  const { ctx, text, roundRect } = painter;
  roundRect(LEFT.x, y - 20, 30, 30, 8);
  ctx.fillStyle = PALETTE.violet;
  ctx.fill();
  text(String(index), LEFT.x + 15, y + 1, { size: 17, weight: 800, color: '#1a1533', align: 'center' });
  text(heading, LEFT.x + 44, y, { size: 21, weight: 700, color: PALETTE.ink });
  for (let line = 0; line < lines.length; line += 1) {
    text(lines[line], LEFT.x + 44, y + 26 + line * 20, { size: 15, color: PALETTE.inkDim });
  }
}

/** The scoring table, as chips with their points. */
function scoring(painter, y) {
  const { ctx, text, roundRect } = painter;
  text('HOW A WORD SCORES', LEFT.x, y, { size: 13, weight: 700, color: PALETTE.inkFaint });
  const rows = [
    ['Every letter', `+${SCORING.lengthPoint} each`, PALETTE.player],
    ['A hard tail  J K Q U V X Y Z', `+${SCORING.hardTailBonus}`, PALETTE.gold],
    ['Answering a hard tail with another', `+${SCORING.doubleSpinBonus} DOUBLE SPIN`, PALETTE.violet],
    ['Bailing out of a turn', `-${SCORING.bailCost}`, PALETTE.danger],
    ['Running out of time', `-${SCORING.timeoutCost}`, PALETTE.danger],
  ];
  for (let index = 0; index < rows.length; index += 1) {
    const rowY = y + 18 + index * 23;
    const [label, value, color] = rows[index];
    if (index % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      ctx.fillRect(LEFT.x - 8, rowY - 3, LEFT.w, 22);
    }
    text(label, LEFT.x, rowY + 13, { size: 14, color: PALETTE.inkDim });
    text(value, LEFT.x + LEFT.w - 4, rowY + 13, { size: 14, weight: 700, color, align: 'right', mono: index !== 2 });
  }

  // The twist, spelled out: the ledger on the play screen is the map of a bird's blind spots.
  const twistY = y + 18 + rows.length * 23 + 4;
  roundRect(LEFT.x - 8, twistY - 4, LEFT.w + 4, 56, 8);
  ctx.fillStyle = 'rgba(181, 140, 242, 0.07)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(181, 140, 242, 0.30)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text('THE TWIST', LEFT.x, twistY + 13, { size: 12, weight: 800, color: PALETTE.violet });
  text('Each bird knows only part of the list. Leave it a tail it has no word for', LEFT.x, twistY + 30, { size: 13, color: PALETTE.inkDim });
  text('and it is stranded — round yours. The Tail Ledger tracks every blind spot.', LEFT.x, twistY + 46, { size: 13, color: PALETTE.inkDim });
}

/** The worked flight on the right: real words, the join highlighted, the tail ring and the log. */
function workedFlight(painter, time) {
  const { ctx, text, panel, roundRect } = painter;
  const { x, w } = RIGHT;
  const y = 132;
  const h = 402;
  panel(x, y, w, h, { fill: 'rgba(12,19,34,0.9)', edge: PALETTE.edge });
  text('A FLIGHT, STEP BY STEP', x + 20, y + 30, { size: 13, weight: 700, color: PALETTE.inkFaint });

  const chain = [
    { word: 'dawn', who: 'launch', note: 'The launch word sets the tail: N.' },
    { word: 'nectar', who: 'player', note: 'You answer N and leave R.' },
    { word: 'rook', who: 'bird', note: 'The bird answers R and lands on K — a hard tail.' },
    { word: 'kayak', who: 'player', note: 'Hard tail answered with a hard tail: DOUBLE SPIN +4.' },
  ];
  let rowY = y + 62;
  for (const step of chain) {
    const accent = step.who === 'player' ? PALETTE.player : step.who === 'bird' ? PALETTE.ai : PALETTE.inkFaint;
    const word = step.word;
    ctx.font = painter.font(26, 700, true);
    const firstWidth = ctx.measureText(word[0]).width;
    const restWidth = ctx.measureText(word.slice(1, -1)).width;
    const lastWidth = ctx.measureText(word[word.length - 1]).width;
    text(word[0], x + 22, rowY + 6, { size: 26, weight: 700, color: PALETTE.violet, mono: true });
    text(word.slice(1, -1), x + 22 + firstWidth, rowY + 6, { size: 26, weight: 700, color: PALETTE.ink, mono: true });
    text(word[word.length - 1], x + 22 + firstWidth + restWidth, rowY + 6, { size: 26, weight: 800, color: PALETTE.gold, mono: true });
    roundRect(x + 19 + firstWidth + restWidth, rowY - 18, lastWidth + 6, 30, 5);
    ctx.strokeStyle = 'rgba(243,194,79,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(step.note, x + 22 + firstWidth + restWidth + lastWidth + 18, rowY, { size: 13, color: PALETTE.inkDim });
    text(step.who === 'launch' ? 'launch' : step.who === 'player' ? 'you' : 'bird', x + w - 22, rowY, { size: 12, weight: 700, color: accent, align: 'right' });
    rowY += 46;
    if (step !== chain[chain.length - 1]) {
      // A thin connector between rows, drawn rather than set, so it cannot crowd the words.
      ctx.fillStyle = 'rgba(94, 106, 132, 0.55)';
      ctx.fillRect(x + 29, rowY - 36, 2, 16);
    }
  }
  // The tail ring and the prompt.
  const ringY = y + h - 74;
  painter.rule(x + 20, ringY - 26, w - 40, PALETTE.edge);
  painter.ring(x + 66, ringY + 6, 30, 'k', { color: PALETTE.violet, size: 30, fill: '#1a1533' });
  text('The tail is K. The next word must start with K.', x + 110, ringY + 2, { size: 15, weight: 600, color: PALETTE.inkDim });
  text('Finish on a tail the bird cannot answer — or reach 40 points first.', x + 110, ringY + 22, { size: 13, color: PALETTE.inkFaint });
}

/** The bottom strip: controls, and the three birds with their clocks. */
function controls(painter) {
  const { ctx, text, panel, roundRect } = painter;
  const y = 596;
  const h = 152;
  panel(72, y, VIEW.width - 144, h, { fill: PALETTE.panel, edge: PALETTE.edge });
  text('CONTROLS', 96, y + 28, { size: 13, weight: 700, color: PALETTE.inkFaint });
  const keys = [
    ['A–Z', 'type a word'],
    ['ENTER', 'fly it'],
    ['BACKSPACE', 'trim'],
    ['TAB', 'bail (costs 3)'],
    ['ESC', 'menu'],
  ];
  let x = 96;
  for (const [key, what] of keys) {
    const kw = painter.measure(key, 13, 800, true) + 18;
    roundRect(x, y + 38, kw, 26, 6);
    ctx.fillStyle = PALETTE.panelHi;
    ctx.fill();
    ctx.strokeStyle = PALETTE.edgeHi;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(key, x + kw / 2, y + 56, { size: 13, weight: 800, color: PALETTE.ink, align: 'center', mono: true });
    text(what, x + kw + 8, y + 56, { size: 13, color: PALETTE.inkDim });
    x += kw + 8 + painter.measure(what, 13) + 26;
  }

  // The three birds, as the difficulty ladder.
  text('THE BIRDS', 96, y + 94, { size: 13, weight: 700, color: PALETTE.inkFaint });
  const cardW = 370;
  const gap = 14;
  for (let index = 0; index < DIFFICULTIES.length; index += 1) {
    const diff = DIFFICULTY[DIFFICULTIES[index]];
    const bx = 96 + index * (cardW + gap);
    const by = y + 104;
    drawBird(painter, bx + 16, by + 16, 12, PALETTE.ai, true);
    text(`${diff.bird} ${diff.species}`, bx + 38, by + 14, { size: 15, weight: 700, color: PALETTE.ink });
    text(`${diff.clocks}s a word — ${diff.blurb}`, bx + 38, by + 34, { size: 11, color: PALETTE.inkDim, maxWidth: cardW - 40 });
  }
}

/** Paint the how-to-play screen. `view` is { time, back }. Returns the back button's rect. */
export function drawHowTo(painter, view) {
  painter.begin();
  painter.backdrop(view.time);
  painter.text('HOW TO PLAY', LEFT.x, 66, { size: 40, weight: 800, color: PALETTE.ink });
  painter.text('TAILSPIN WORDS', VIEW.width - LEFT.x, 62, { size: 14, weight: 700, color: PALETTE.violet, align: 'right' });

  rule(painter, 1, 'CHAIN THE TAILS', [
    'Each word must start with the last letter of the word before it.',
    'Ember → river → rose → eagle. The letter you leave is the tail.',
  ], RULE_TOP);
  rule(painter, 2, 'NO WORD TWICE', [
    'A word already flown in this round is dead. New round, new flight.',
    'The dictionary holds everyday words only — no names or places.',
  ], RULE_TOP + RULE_GAP);
  rule(painter, 3, 'BEAT THE CLOCK', [
    `You get ${DIFFICULTY.relaxed.clocks}–${DIFFICULTY.brutal.clocks} seconds a word, by bird. Bail and the bird inherits the tail.`,
    `First to ${MATCH.target} wins the round — best of ${MATCH.rounds} takes the match.`,
  ], RULE_TOP + RULE_GAP * 2);

  scoring(painter, 384);

  workedFlight(painter, view.time);
  controls(painter);
  const back = painter.button(VIEW.width - 72 - 220, 70, 220, '‹  BACK TO THE NEST', { hot: view.pointerHot === 'back', accent: PALETTE.violet });
  return { back };
}
