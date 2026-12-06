// The referee: one round of Tailspin as a small state machine, with no drawing and no browser in
// it. A round is a flight of words, and each word has to start on the previous word's last letter
// (its "tail"). turn() says whose move it is; play() lands a word; bail() and timeOut() give a
// turn up; the round ends when one side is stranded or reaches the target.
import { CLOCK, LAUNCH_WORDS, MATCH, SCORING } from './config.js';
import { rejectionReason, scoreWord } from './words.js';

export const PHASE = {
  /** The round under way, the player to answer. */
  PLAYER: 'player',
  /** The round under way, the bird to answer. */
  BIRD: 'bird',
  /** The round is over; `over` says how. */
  OVER: 'over',
};

export const REASON = {
  /** The player gave up the turn; the bird has to answer the same tail. */
  BAIL: 'bail',
  /** The player's clock ran out; the bird has to answer the same tail. */
  TIMEOUT: 'timeout',
  /** The side whose turn it was found no word; the other wins the round. */
  STRANDED: 'stranded',
  /** A side reached the target. */
  TARGET: 'target',
  /** The bird could not answer: the player wins. */
  BIRD_STUCK: 'bird-stuck',
};

/** What the player's move may be, for input.js and the renderer to agree on. */
export const MOVE = { WORD: 'word', BAIL: 'bail' };

/**
 * Create a round. `settings` is { difficulty, launch } where launch is a word from LAUNCH_WORDS
 * or null for a seeded one. The returned object owns all state; every change goes through a
 * method that returns an event, so main.js can react without this module knowing about drawing,
 * sound or the DOM.
 */
export function createRound(bank, settings, random) {
  const clockSeconds = CLOCK[settings.difficulty] ?? CLOCK.sharp;
  const launch = settings.launch ?? LAUNCH_WORDS[Math.floor(random() * LAUNCH_WORDS.length)];

  const state = {
    phase: PHASE.PLAYER,
    words: [],
    playerScore: 0,
    birdScore: 0,
    clock: clockSeconds,
    clockMax: clockSeconds,
    tail: launch[launch.length - 1],
    tailsSeen: new Set(),
    used: new Set(),
    answeredHardTail: false,
    last: null,
    over: null,
  };

  /** Put the launch word on the board and hand the first turn to the player. */
  function open() {
    state.words.push({ word: launch, who: 'launch', points: 0, parts: [], freshTail: true, hard: false });
    state.used.add(launch);
    state.tailsSeen.add(state.tail);
    state.last = null;
    return { type: 'open', word: launch };
  }

  /** Whose move it is: 'player', 'bird', or null once the round is over. */
  function turn() {
    return state.phase === PHASE.OVER ? null : state.phase;
  }

  /** The letter the next word must start with. */
  function requiredLetter() {
    return state.tail;
  }

  /** What `word` would score if played now, and the parts it is made of; never mutates. */
  function preview(word) {
    return scoreWord(bank, word, state.tailsSeen, state.answeredHardTail);
  }

  /** Why `word` cannot be played now (null when it can); the one place a refusal is explained. */
  function whyNot(word) {
    const previous = state.words.length > 0 ? state.words[state.words.length - 1].word : null;
    return rejectionReason(bank, word, previous, state.used);
  }

  /** Land a word for `who`, and move the turn on unless the round has ended. */
  function land(word, who) {
    const scored = preview(word);
    const entry = { word, who, points: scored.points, parts: scored.parts, freshTail: scored.freshTail, hard: scored.hard };
    state.words.push(entry);
    state.last = entry;
    state.used.add(word);
    state.tailsSeen.add(scored.tail);
    state.tail = scored.tail;
    state.answeredHardTail = scored.hard;
    if (who === 'player') state.playerScore += scored.points;
    else state.birdScore += scored.points;
    finishIfDone();
    return scored;
  }

  function finishIfDone() {
    if (state.playerScore >= MATCH.target) state.over = { winner: 'player', reason: REASON.TARGET };
    else if (state.birdScore >= MATCH.target) state.over = { winner: 'bird', reason: REASON.TARGET };
    if (state.over !== null) state.phase = PHASE.OVER;
  }

  /** The player plays `word` (already lower-cased and trimmed). */
  function play(word) {
    if (state.phase !== PHASE.PLAYER) return { ok: false, reason: 'not-your-turn' };
    const refusal = whyNot(word);
    if (refusal !== null) return { ok: false, reason: refusal.code, message: refusal.message };
    const scored = land(word, 'player');
    if (state.over === null) {
      state.phase = PHASE.BIRD;
      state.clock = clockSeconds;
    }
    return { ok: true, scored };
  }

  /** The bird plays `word`; the bird never runs out of time, only out of words. */
  function birdPlay(word) {
    if (state.phase !== PHASE.BIRD) return { ok: false, reason: 'not-bird-turn' };
    const refusal = whyNot(word);
    if (refusal !== null) return { ok: false, reason: refusal.code };
    const scored = land(word, 'bird');
    if (state.over === null) {
      state.phase = PHASE.PLAYER;
      state.clock = clockSeconds;
    }
    return { ok: true, scored };
  }

  /** The bird has no answer: the player wins the round. */
  function birdStuck() {
    if (state.phase !== PHASE.BIRD) return null;
    state.over = { winner: 'player', reason: REASON.BIRD_STUCK };
    state.phase = PHASE.OVER;
    return state.over;
  }

  /** The player gives the turn up. The points go, the tail stays, the bird answers. */
  function giveUp(reason) {
    if (state.phase !== PHASE.PLAYER) return null;
    const cost = reason === REASON.TIMEOUT ? SCORING.timeoutCost : SCORING.bailCost;
    state.playerScore = Math.max(0, state.playerScore - cost);
    state.phase = PHASE.BIRD;
    state.clock = clockSeconds;
    return { cost, reason };
  }

  /** One tick of the clock. Returns 'timeout' or 'bird-timeout' the tick it empties. */
  function tick(dt) {
    if (state.phase === PHASE.PLAYER || state.phase === PHASE.BIRD) {
      state.clock = Math.max(0, state.clock - dt);
      if (state.clock === 0) return state.phase === PHASE.PLAYER ? 'timeout' : 'bird-timeout';
    }
    return null;
  }

  return { state, open, turn, requiredLetter, preview, whyNot, play, birdPlay, birdStuck, giveUp, tick, clockSeconds };
}
