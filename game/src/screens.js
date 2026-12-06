// The screens between rounds: the round break (who took it, and why), the match end (who won the
// night), and the small pause panel. Each is a card over the play table with its buttons.
import { MATCH, PALETTE, VIEW } from './config.js';
import { drawBird } from './hud.js';

const CARD = { w: 720 };

function overCard(painter, time, title, accent, kicker, lines, buttons) {
  const { ctx, text, roundRect } = painter;
  const h = 330;
  const x = (VIEW.width - CARD.w) / 2;
  const y = (VIEW.height - h) / 2 - 30;
  // A dim over the table so the card reads.
  ctx.fillStyle = 'rgba(4, 8, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  painter.panel(x, y, CARD.w, h, { fill: PALETTE.panel, edge: accent, line: 2 });
  text(kicker, VIEW.width / 2, y + 52, { size: 13, weight: 700, color: PALETTE.inkFaint, align: 'center' });
  text(title, VIEW.width / 2, y + 108, { size: 52, weight: 800, color: accent, align: 'center' });
  for (let index = 0; index < lines.length; index += 1) {
    text(lines[index], VIEW.width / 2, y + 150 + index * 26, { size: 17, color: PALETTE.inkDim, align: 'center' });
  }
  const rects = [];
  const count = buttons.length;
  const bw = 210;
  const gap = 18;
  const startX = VIEW.width / 2 - (count * bw + (count - 1) * gap) / 2;
  const by = y + h - 76;
  for (let index = 0; index < count; index += 1) {
    rects.push(painter.button(startX + index * (bw + gap), by, bw, buttons[index].label, { hot: buttons[index].hot, accent }));
  }
  return rects;
}

/**
 * The round break. `view` is { round, winner, reason, playerScore, birdScore, wins, bird, matchOver,
 * nextIsBird, time, pointerHot }. Returns the button rects in order.
 */
export function drawRoundBreak(painter, view) {
  painter.begin();
  painter.backdrop(view.time);
  const playerTook = view.winner === 'player';
  const accent = playerTook ? PALETTE.player : PALETTE.ai;
  const title = playerTook ? 'ROUND WON' : 'ROUND LOST';
  const kicker = `ROUND ${view.round} OF ${MATCH.rounds}`;
  const reason = view.reason === 'bird-stuck'
    ? `${view.bird} had no answer to the tail ${view.tail.toUpperCase()}.`
    : view.reason === 'target'
      ? `${playerTook ? 'You' : view.bird} reached ${MATCH.target} points first.`
      : `${view.bird} was stranded on ${view.tail.toUpperCase()}.`;
  const lines = [
    reason,
    `Score this round:  you ${view.playerScore}  ·  ${view.bird} ${view.birdScore}`,
    `Rounds:  you ${view.wins.player}  ·  ${view.bird} ${view.wins.bird}`,
  ];
  const buttons = view.matchOver
    ? [{ label: 'PLAY THE MATCH AGAIN', hot: true, key: 'again' }, { label: 'BACK TO THE NEST', hot: false, key: 'menu' }]
    : [{ label: 'NEXT ROUND  ▶', hot: true, key: 'next' }, { label: 'BACK TO THE NEST', hot: false, key: 'menu' }];
  const rects = overCard(painter, view.time, title, accent, kicker, lines, buttons);
  return rects.map((rect, index) => ({ ...rect, key: buttons[index].key }));
}

/**
 * The match end. `view` is { winner, wins, record, playerRounds, birdRounds, time, pointerHot }.
 */
export function drawMatchEnd(painter, view) {
  painter.begin();
  painter.backdrop(view.time);
  const playerWon = view.winner === 'player';
  const accent = playerWon ? PALETTE.gold : PALETTE.ai;
  drawBird(painter, VIEW.width / 2, 250, 44, playerWon ? PALETTE.player : PALETTE.ai, true);
  const lines = [
    `Rounds:  you ${view.wins.player}  ·  ${view.bird} ${view.wins.bird}`,
    `Round points:  you ${view.playerRounds}  ·  ${view.bird} ${view.birdRounds}`,
    view.record.played === 0 ? 'A clean flight.' : `Your record:  ${view.record.played} matches, ${view.record.matchesWon} won, best round ${view.record.bestRound}.`,
  ];
  const buttons = [
    { label: 'REMATCH', hot: true, key: 'again' },
    { label: 'CHOOSE A BIRD', hot: false, key: 'menu' },
  ];
  const rects = overCard(painter, view.time, playerWon ? 'YOU WIN THE NIGHT' : 'THE BIRD WINS', accent, 'THE MATCH IS OVER', lines, buttons);
  return rects.map((rect, index) => ({ ...rect, key: buttons[index].key }));
}

/** The pause panel over a live round. Returns the button rects. */
export function drawPaused(painter, view) {
  const { ctx, text, roundRect } = painter;
  ctx.fillStyle = 'rgba(4, 8, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 520;
  const h = 250;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  painter.panel(x, y, w, h, { fill: PALETTE.panel, edge: PALETTE.violet, line: 2 });
  text('PAUSED', VIEW.width / 2, y + 64, { size: 44, weight: 800, color: PALETTE.ink, align: 'center' });
  text('The clock waits with you.', VIEW.width / 2, y + 96, { size: 16, color: PALETTE.inkDim, align: 'center' });
  const resume = painter.button(x + 30, y + h - 76, 210, 'RESUME  ▶', { hot: true });
  const menu = painter.button(x + w - 240, y + h - 76, 210, 'QUIT TO NEST', { hot: false, accent: PALETTE.danger });
  return [
    { ...resume, key: 'resume' },
    { ...menu, key: 'menu' },
  ];
}
