// A match of Tailspin Words: the best-of-three series that wraps rounds, the between-rounds break,
// and the record kept between visits. It owns the flow (title → round → break → round → end) and
// hands each frame to the screen the flow is on, but it draws nothing and reads no input itself.
import { MATCH } from './config.js';
import { createRound } from './round.js';

/**
 * Create a match over `bank` at `difficulty`. `random` is a seeded source. The match answers
 * next() with the screen to show and owns one round at a time.
 */
export function createMatch(bank, difficulty, random) {
  const wins = { player: 0, bird: 0 };
  const totals = { player: 0, bird: 0 };
  let roundIndex = 0;
  let round = null;
  let screen = 'title';
  let lastBreak = null;

  function beginRound() {
    roundIndex += 1;
    round = createRound(bank, { difficulty, launch: null }, random);
    round.open();
    screen = 'play';
    return round;
  }

  /** A round ended: note who took it, whether the match is decided, and show the break. */
  function finishRound() {
    const over = round.state.over;
    const winner = over.winner;
    wins[winner] += 1;
    totals.player += round.state.playerScore;
    totals.bird += round.state.birdScore;
    lastBreak = {
      round: roundIndex,
      winner,
      reason: over.reason,
      tail: round.state.tail,
      playerScore: round.state.playerScore,
      birdScore: round.state.birdScore,
      wins: { ...wins },
      matchOver: wins.player >= MATCH.wins || wins.bird >= MATCH.wins,
    };
    screen = 'roundBreak';
    return lastBreak;
  }

  return {
    get screen() {
      return screen;
    },
    get round() {
      return round;
    },
    get roundIndex() {
      return roundIndex;
    },
    get wins() {
      return wins;
    },
    get totals() {
      return totals;
    },
    get lastBreak() {
      return lastBreak;
    },
    beginRound,
    finishRound,
    setScreen(next) {
      screen = next;
    },
    /** Whether the match has a winner, and who. */
    decided() {
      return wins.player >= MATCH.wins ? 'player' : wins.bird >= MATCH.wins ? 'bird' : null;
    },
  };
}
