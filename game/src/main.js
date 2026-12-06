// The orchestra: boots the word bank and the renderer, owns the screen flow (title, how-to-play,
// play, round break, match end, pause), turns input into moves, and runs the match loop. The rules
// live in round.js, the opponent's choices in opponent.js, and everything drawn in render.js.
import { CLOCK, DIFFICULTY } from './config.js';
import { createWordBank } from './words.js';
import { PHASE, REASON } from './round.js';
import { chooseReply, thinkTime } from './opponent.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN } from './render.js';
import { createMatch } from './match.js';
import { createRandom } from './random.js';
import { readRecord, writeRecord } from './record.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const bank = createWordBank();
const renderer = createRenderer(canvas);
const record = readRecord();

let screen = SCREEN.TITLE;
let now = 0;
let match = null;
let round = null;
let difficulty = 'sharp';
let input = null;
let layout = { buttons: [], cards: [] };
let typed = '';
let feedback = null;
let thinking = null;
let pausedFrom = null;
let selectedLaunch = null;

function announce(message) {
  status.textContent = message;
}

// ---- the view-models the renderer paints ----

function birdOf(key) {
  return DIFFICULTY[key] ?? DIFFICULTY.sharp;
}

function recordView() {
  const winsSoFar = record.played;
  return {
    played: winsSoFar,
    matchesWon: record.matchesWon,
    roundsWon: record.roundsWon,
    bestRound: record.bestRound,
  };
}

function playView() {
  const state = round.state;
  const diff = birdOf(difficulty);
  const tail = state.tail;
  const last = state.last;
  let prompt = 'Your move';
  let promptSub = 'type a word';
  if (state.phase === PHASE.BIRD) {
    prompt = `${diff.bird} is thinking`;
    promptSub = 'watch the flight';
  } else if (state.phase === PHASE.OVER) {
    prompt = 'Round over';
    promptSub = '';
  }
  // The ledger reads the bird's knowledge, not the dictionary: at Pip's depth X has no answer at
  // all, so the table is the map of where each bird can be stranded.
  const depth = birdOf(difficulty).depth;
  const total = Math.max(1, bank.words.size);
  const ledger = ['j', 'k', 'q', 'u', 'v', 'x', 'y', 'z'].map((letter) => ({
    letter,
    count: bank.replyCount(letter, depth),
    share: (bank.startCount.get(letter) ?? 0) / total,
  }));
  return {
    time: now,
    turn: round.turn(),
    bird: diff.bird,
    species: diff.species,
    score: { player: state.playerScore, bird: state.birdScore },
    wins: { player: match.wins.player, bird: match.wins.bird },
    clock: state.clock,
    clockMax: state.clockMax,
    tail,
    prompt,
    promptSub,
    entries: state.words,
    thinking,
    typed,
    preview: state.phase === PHASE.PLAYER && typed.length > 0 ? safePreview(typed) : null,
    ledger,
    feedback,
  };
}

function safePreview(word) {
  const refusal = round.whyNot(word);
  if (refusal !== null) return null;
  return round.preview(word);
}

// ---- moves ----

function beginMatch() {
  match = createMatch(bank, difficulty, createRandom(seed ^ (Date.now() & 0xffff)));
  match.beginRound();
  round = match.round;
  typed = '';
  feedback = null;
  thinking = null;
  screen = SCREEN.PLAY;
  announce(`Round ${match.roundIndex}. The launch word is ${round.state.words[0].word}. Your move.`);
}

function endRound() {
  const summary = match.finishRound();
  // Keep the record the title and the match-end card read. Every round the player takes counts;
  // a match counts as played, and as won, only once it is decided.
  if (summary.winner === 'player') {
    record.roundsWon += 1;
    record.bestRound = Math.max(record.bestRound, summary.playerScore);
  }
  if (summary.matchOver) {
    record.played += 1;
    if (summary.winner === 'player') record.matchesWon += 1;
  }
  if (summary.winner === 'player' || summary.matchOver) writeRecord(record);
  // The final round still shows its break card; its `next` is what opens the match result.
  screen = SCREEN.ROUND_BREAK;
  announce(`${summary.winner === 'player' ? 'You win' : 'You lose'} round ${summary.round}. You ${summary.playerScore}, ${birdOf(difficulty).bird} ${summary.birdScore}.`);
}

function startNextRound() {
  const decided = match.decided();
  if (decided !== null) {
    screen = SCREEN.MATCH_END;
    announce(decided === 'player' ? 'You win the match.' : `${birdOf(difficulty).bird} wins the match.`);
    return;
  }
  match.beginRound();
  round = match.round;
  typed = '';
  feedback = null;
  thinking = null;
  screen = SCREEN.PLAY;
  announce(`Round ${match.roundIndex}. The launch word is ${round.state.words[0].word}.`);
}

/** A legal word lands; then the bird answers after its think. */
function submitWord() {
  if (screen !== SCREEN.PLAY || round.state.phase !== PHASE.PLAYER) return;
  const word = typed.toLowerCase();
  if (word.length === 0) return;
  const result = round.play(word);
  if (!result.ok) {
    feedback = { tone: 'bad', message: result.message ?? 'That word cannot follow.', detail: `${round.requiredLetter().toUpperCase()} tail` };
    announce(result.message ?? 'Refused.');
    typed = '';
    return;
  }
  const scored = result.scored;
  const parts = scored.parts.map((part) => `${part.label} ${part.points}`).join(' · ');
  feedback = { tone: scored.hard ? 'gold' : 'good', message: `${word} scores ${scored.points}.`, detail: parts };
  announce(`${word} scores ${scored.points}. The tail is ${scored.tail}.`);
  typed = '';
  if (round.state.over !== null) {
    finishIfOver();
    return;
  }
  thinking = { until: now + thinkTime(difficultyDepth(), Math.random), word: null, typed: '' };
  round.state.clock = CLOCK[difficulty] ?? CLOCK.sharp;
  routeBird();
}

function routeBird() {
  const state = round.state;
  if (state.phase !== PHASE.BIRD) return;
  const depth = difficultyDepth();
  const reply = chooseReply(bank, state.tail, state.used, state.tailsSeen, depth, Math.random);
  thinking = { until: now + thinkTime(depth, Math.random), word: reply, typed: '' };
  state._birdReply = reply;
}

function difficultyDepth() {
  return birdOf(difficulty).depth;
}

function playBirdReply() {
  const state = round.state;
  if (state.phase !== PHASE.BIRD) return;
  const reply = state._birdReply;
  if (reply === null || reply === undefined) {
    round.birdStuck();
    feedback = { tone: 'gold', message: 'The bird has no answer!', detail: 'Round to you' };
    announce('The bird is stranded. You win the round.');
    endRound();
    return;
  }
  const result = round.birdPlay(reply);
  if (!result.ok) {
    round.birdStuck();
    endRound();
    return;
  }
  const scored = result.scored;
  feedback = {
    tone: 'neutral',
    message: `${birdOf(difficulty).bird} plays ${reply} — tail ${scored.tail.toUpperCase()}. Your move.`,
    detail: scored.hard ? `hard tail, +${scored.points}` : `+${scored.points}`,
  };
  announce(`${birdOf(difficulty).bird} plays ${reply}. The tail is ${scored.tail}.`);
  thinking = null;
  state._birdReply = null;
  if (state.over !== null) finishIfOver();
}

function finishIfOver() {
  if (round.state.over !== null) {
    if (round.state.over.winner === 'bird') {
      feedback = { tone: 'bad', message: `${birdOf(difficulty).bird} reached ${round.state.birdScore} points.`, detail: 'Round lost' };
    }
    endRound();
  }
}

function bail() {
  if (screen !== SCREEN.PLAY || round.state.phase !== PHASE.PLAYER) return;
  const tail = round.state.tail.toUpperCase();
  const given = round.giveUp(REASON.BAIL);
  typed = '';
  feedback = { tone: 'neutral', message: `Bailed on the tail ${tail}. Cost: ${given.cost} points.`, detail: 'The bird answers the same tail' };
  announce(`You bailed. Minus ${given.cost} points. The bird answers the same tail.`);
  routeBird();
  round.state.clock = CLOCK[difficulty] ?? CLOCK.sharp;
}

function timeout() {
  if (round.state.phase !== PHASE.PLAYER) return;
  const tail = round.state.tail.toUpperCase();
  round.giveUp(REASON.TIMEOUT);
  typed = '';
  feedback = { tone: 'bad', message: `Time! The tail ${tail} goes to ${birdOf(difficulty).bird}.`, detail: 'Clock ran out' };
  announce('Time ran out. The bird answers.');
  routeBird();
}

// ---- the loop ----

function tick(dt) {
  if (screen === SCREEN.PLAY) {
    const state = round.state;
    if (state.phase === PHASE.PLAYER) {
      const emptied = round.tick(dt);
      if (emptied === 'timeout') timeout();
    } else if (state.phase === PHASE.BIRD) {
      round.tick(dt);
      if (thinking !== null) {
        if (now >= thinking.until) {
          if (state._birdReply === undefined || state._birdReply === null) routeBird();
          playBirdReply();
        }
      }
    }
  }
}

let last = performance.now();
function frame(millis) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.2, (millis - last) / 1000);
  last = millis;
  now += dt;
  // Input first, so a key press lands on the state this frame draws, not the one before it.
  if (input !== null) handle(input);
  if (screen !== SCREEN.PAUSED) tick(dt);
  layout = renderer.draw(screen, viewFor(screen));
  handlePointer();
}

function viewFor(which) {
  if (which === SCREEN.TITLE) {
    return { time: now, selected: difficulty, record: recordView(), dictionarySize: bank.size, pointerHot: pointerHot, focus: null };
  }
  if (which === SCREEN.HOW_TO) {
    return { time: now, pointerHot: pointerHot };
  }
  if (which === SCREEN.PLAY) return playView();
  if (which === SCREEN.PAUSED) {
    const base = playView();
    return { ...base, buttons: [] };
  }
  if (which === SCREEN.ROUND_BREAK) {
    const summary = match.lastBreak;
    return { ...summary, bird: birdOf(difficulty).bird, nextIsBird: false, time: now, pointerHot };
  }
  if (which === SCREEN.MATCH_END) {
    return {
      winner: match.decided(),
      wins: { ...match.wins },
      bird: birdOf(difficulty).bird,
      playerRounds: match.totals.player,
      birdRounds: match.totals.bird,
      record: recordView(),
      time: now,
      pointerHot,
    };
  }
  return { time: now };
}

let pointerHot = null;
let pointerPoint = { x: -1, y: -1 };

/** Highlight the button or card under the pointer, from the layout drawn last frame. */
function handlePointer() {
  if (!input.pointer.inside) {
    pointerHot = null;
    return;
  }
  const point = renderer.toLogical(input.pointer.x, input.pointer.y);
  pointerPoint = point;
  pointerHot = null;
  for (const item of layout.buttons) {
    if (renderer.hit(item, point)) {
      pointerHot = item.key;
      return;
    }
  }
  for (const card of layout.cards ?? []) {
    if (renderer.hit(card, point)) {
      pointerHot = card.key;
      return;
    }
  }
}

function click(point) {
  for (const item of layout.buttons) {
    if (renderer.hit(item, point)) {
      press(item.key);
      return;
    }
  }
  for (const card of layout.cards ?? []) {
    if (renderer.hit(card, point)) {
      difficulty = card.key;
      announce(`Difficulty ${birdOf(difficulty).name}.`);
      return;
    }
  }
}

function press(key) {
  if (key === 'start') {
    beginMatch();
  } else if (key === 'rules') {
    screen = SCREEN.HOW_TO;
  } else if (key === 'back') {
    screen = SCREEN.TITLE;
  } else if (key === 'next') {
    startNextRound();
  } else if (key === 'again') {
    beginMatch();
  } else if (key === 'menu') {
    screen = SCREEN.TITLE;
    match = null;
    round = null;
  } else if (key === 'resume') {
    screen = pausedFrom ?? SCREEN.PLAY;
    pausedFrom = null;
  }
}

function handle(input) {
  for (const event of input.take()) {
    if (event.type === 'down') {
      const point = renderer.toLogical(event.x, event.y);
      click(point);
      continue;
    }
    if (event.type === 'menu') {
      if (screen === SCREEN.HOW_TO) screen = SCREEN.TITLE;
      else if (screen === SCREEN.PLAY) {
        pausedFrom = SCREEN.PLAY;
        screen = SCREEN.PAUSED;
      } else if (screen === SCREEN.PAUSED) {
        screen = pausedFrom ?? SCREEN.PLAY;
        pausedFrom = null;
      } else if (screen === SCREEN.ROUND_BREAK || screen === SCREEN.MATCH_END) screen = SCREEN.TITLE;
      continue;
    }
    if (screen === SCREEN.TITLE) {
      if (event.type === 'submit') beginMatch();
      else if (event.type === 'letter') {
        if (event.letter === 'h') screen = SCREEN.HOW_TO;
        else if (event.letter === '1') difficulty = 'relaxed';
        else if (event.letter === '2') difficulty = 'sharp';
        else if (event.letter === '3') difficulty = 'brutal';
      } else if (event.type === 'tab') screen = SCREEN.HOW_TO;
      continue;
    }
    if (screen === SCREEN.HOW_TO) {
      if (event.type === 'submit' || event.type === 'menu') screen = SCREEN.TITLE;
      continue;
    }
    if (screen === SCREEN.ROUND_BREAK) {
      if (event.type === 'submit') startNextRound();
      continue;
    }
    if (screen === SCREEN.MATCH_END) {
      if (event.type === 'submit') beginMatch();
      continue;
    }
    if (screen !== SCREEN.PLAY) continue;
    if (round.state.phase !== PHASE.PLAYER) continue;
    if (event.type === 'letter') {
      if (typed.length < 14) typed += event.letter;
    } else if (event.type === 'erase') {
      typed = typed.slice(0, -1);
    } else if (event.type === 'submit') {
      submitWord();
    } else if (event.type === 'tab') {
      bail();
    }
  }
}

// ---- boot ----

function boot() {
  input = createInput(canvas);
  announce('Tailspin Words. Press Enter to spin a word, or H for how to play.');
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot, { bank, renderer, difficulty, record, seed });
} else {
  boot();
}
