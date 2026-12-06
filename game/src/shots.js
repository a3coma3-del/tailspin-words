// The screenshot scenes behind ?shot=title|howto|play|break|end. Each replays real play for a fixed
// number of turns with a seeded random, so the frame is a game a player really could have played
// rather than a mock-up, and the same seed always gives the same frame. Each scene paints twice and
// then sets window.__shotReady for the screenshot tool.
import { DIFFICULTY, MATCH } from './config.js';
import { createRound } from './round.js';
import { createRandom } from './random.js';
import { SCREEN } from './render.js';

/** A full-round script: a fixed opening, then the player's and the bird's words, with a hard tail,
 * a Double Spin and a fresh tail so the scoring the game teaches is all on screen. */
const SCRIPTS = {
  play: {
    launch: 'ember',
    difficulty: 'sharp',
    typed: 'waltz',
    moves: [
      ['player', 'river'],
      ['bird', 'rook'],
      ['player', 'kayak'],
      ['bird', 'kite'],
      ['player', 'eagle'],
      ['bird', 'elm'],
      ['player', 'meadow'],
    ],
  },
  break: {
    launch: 'lantern',
    difficulty: 'sharp',
    typed: null,
    moves: [
      ['player', 'nectar'],
      ['bird', 'rook'],
      ['player', 'kayak'],
      ['bird', 'kite'],
      ['player', 'eagle'],
      ['bird', 'elm'],
      ['player', 'meadow'],
      ['bird', 'willow'],
      ['player', 'wander'],
    ],
  },
};

/** The tail ledger for a scene: how many answers the bird of that depth still has per hard tail. */
function ledgerFor(bank, depth) {
  return ['j', 'k', 'q', 'u', 'v', 'x', 'y', 'z'].map((letter) => ({
    letter,
    count: bank.replyCount(letter, depth),
    share: (bank.startCount.get(letter) ?? 0) / Math.max(1, bank.size),
  }));
}

/** Replay a script into a round, returning the round and the last feedback line. */
function replay(bank, script, random) {
  const round = createRound(bank, { difficulty: script.difficulty, launch: script.launch }, random);
  round.open();
  let feedback = null;
  for (const [who, word] of script.moves) {
    if (round.state.over !== null) break;
    const result = who === 'player' ? round.play(word) : round.birdPlay(word);
    if (!result.ok) continue;
    const scored = result.scored;
    if (who === 'player') {
      feedback = {
        tone: scored.hard ? 'gold' : 'good',
        message: `${word} scores ${scored.points}.`,
        detail: scored.parts.map((part) => `${part.label} ${part.points}`).join(' · '),
      };
    } else {
      feedback = {
        tone: 'neutral',
        message: `${DIFFICULTY[script.difficulty].bird} plays ${word} — tail ${scored.tail.toUpperCase()}. Your move.`,
        detail: scored.hard ? `hard tail, +${scored.points}` : `+${scored.points}`,
      };
    }
  }
  return { round, feedback };
}

/** The view-model a shot scene hands the renderer, plus the screen it is on. */
function sceneFor(name, ctx) {
  const random = createRandom(ctx.seed);
  if (name === 'howto') {
    return { screen: SCREEN.HOW_TO, view: { time: 6.2, pointerHot: null } };
  }
  if (name === 'title') {
    return {
      screen: SCREEN.TITLE,
      view: {
        time: 4.1,
        selected: 'sharp',
        record: { played: 6, matchesWon: 4, roundsWon: 11, bestRound: 52 },
        dictionarySize: ctx.bank.size,
        pointerHot: 'start',
        focus: null,
      },
    };
  }
  if (name === 'break') {
    const script = SCRIPTS.break;
    const { round } = replay(ctx.bank, script, random);
    // The round break card: the player took the round.
    return {
      screen: SCREEN.ROUND_BREAK,
      view: {
        time: 3.3,
        round: 2,
        winner: 'player',
        reason: 'target',
        tail: round.state.tail,
        playerScore: MATCH.target,
        birdScore: Math.max(0, Math.min(MATCH.target - 8, round.state.birdScore)),
        wins: { player: 1, bird: 1 },
        bird: DIFFICULTY[script.difficulty].bird,
        matchOver: false,
        nextIsBird: false,
        pointerHot: 'next',
      },
    };
  }
  if (name === 'end') {
    const diff = DIFFICULTY[SCRIPTS.break.difficulty];
    return {
      screen: SCREEN.MATCH_END,
      view: {
        time: 3.9,
        winner: 'player',
        wins: { player: 2, bird: 1 },
        bird: diff.bird,
        playerRounds: 102,
        birdRounds: 84,
        record: ctx.record,
        pointerHot: 'again',
      },
    };
  }
  if (name === 'paused') {
    const { round } = replay(ctx.bank, SCRIPTS.play, random);
    const diff = DIFFICULTY[SCRIPTS.play.difficulty];
    return {
      screen: SCREEN.PAUSED,
      view: {
        time: 9.4,
        turn: 'player',
        bird: diff.bird,
        species: diff.species,
        score: { player: round.state.playerScore, bird: round.state.birdScore },
        wins: { player: 1, bird: 0 },
        clock: round.state.clockMax * 0.42,
        clockMax: round.state.clockMax,
        tail: round.state.tail,
        prompt: 'Your move',
        promptSub: 'type a word',
        entries: round.state.words,
        thinking: null,
        typed: 'wal',
        preview: null,
        ledger: ledgerFor(ctx.bank, diff.depth),
        feedback: null,
      },
    };
  }
  // play (also the default for an unknown name)
  const script = SCRIPTS.play;
  const { round, feedback } = replay(ctx.bank, script, random);
  const diff = DIFFICULTY[script.difficulty];
  const typed = script.typed;
  const preview = (() => {
    const refusal = round.whyNot(typed);
    if (refusal !== null) return null;
    return round.preview(typed);
  })();
  return {
    screen: SCREEN.PLAY,
    view: {
      time: 9.4,
      turn: round.turn(),
      bird: diff.bird,
      species: diff.species,
      score: { player: round.state.playerScore, bird: round.state.birdScore },
      wins: { player: 1, bird: 0 },
      clock: Math.max(8, round.state.clockMax * 0.42),
      clockMax: round.state.clockMax,
      tail: round.state.tail,
      prompt: 'Your move',
      promptSub: 'type a word',
      entries: round.state.words,
      thinking: null,
      typed,
      preview,
      ledger: ledgerFor(ctx.bank, diff.depth),
      feedback,
    },
  };
}

/**
 * Stage a named screenshot scene: paint it twice and set window.__shotReady. `ctx` is { bank,
 * renderer, difficulty, record, seed }.
 */
export function stageShot(name, ctx) {
  const scene = sceneFor(name, ctx);
  let painted = 0;
  function paint() {
    ctx.renderer.draw(scene.screen, scene.view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}
