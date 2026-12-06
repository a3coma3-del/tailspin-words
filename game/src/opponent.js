// The opponent's brain: it answers the tail it is handed with a word from the part of the
// dictionary it knows, choosing the answer that leaves the player the tightest tail. Each bird
// knows a different slice of the list, so the difficulty is in what it knows, not in luck.
import { AI, SCORING } from './config.js';

/** How hard a word is to answer, from what the opponent knows: a hard tail, a fresh tail and a
 * small pool of replies all raise it. */
function pressure(bank, word, tailsSeen, depth) {
  const tail = word[word.length - 1];
  const replies = bank.replyCount(tail, depth);
  let value = Math.min(4, word.length * 0.3);
  if (SCORING.hardTails.includes(tail)) value += 5;
  if (!tailsSeen.has(tail)) value += 2;
  value += Math.max(0, 5 - Math.log10(Math.max(1, replies)) * 2.2);
  return value;
}

/**
 * The word the opponent plays in answer to `tail`. `used` is the words already flown, `tailsSeen`
 * the tail letters already landed on, `depth` how much of the dictionary it knows, `random` a
 * seeded random source. Returns null when it finds no answer, which costs it the round.
 */
export function chooseReply(bank, tail, used, tailsSeen, depth, random) {
  const pool = bank.known(tail, depth);
  if (pool.length === 0) return null;

  // It weighs a spread of the pool: the commonest words it knows, plus a random sample deeper
  // in, so its play is varied and not always the same commonest word.
  const candidates = [];
  const seen = new Set();
  const take = (word) => {
    if (used.has(word) || seen.has(word)) return;
    seen.add(word);
    candidates.push(word);
  };
  for (let index = 0; index < Math.min(pool.length, AI.sample); index += 1) take(pool[index]);
  for (let pick = 0; pick < AI.sample && pool.length > AI.sample; pick += 1) {
    take(pool[AI.sample + Math.floor(random() * (pool.length - AI.sample))]);
  }
  if (candidates.length === 0) return null;

  // On the top difficulty it looks one move ahead: how few answers the player would be left with.
  const lookahead = depth >= 2;
  const noise = AI.noise * (2 - depth * 0.6);
  let best = null;
  let bestValue = -Infinity;
  for (const word of candidates) {
    let value = pressure(bank, word, tailsSeen, depth);
    // Never hand over a tail it could not answer itself: that is a self-trap.
    if (bank.replyCount(word[word.length - 1], depth) <= 1) value -= 10;
    if (lookahead) {
      const next = bank.known(word[word.length - 1], depth);
      let answers = 0;
      for (const reply of next) if (!used.has(reply) && reply !== word) answers += 1;
      if (answers === 0) value += 25;
      else if (answers < 4) value += 5;
    }
    value += random() * noise;
    if (value > bestValue) {
      bestValue = value;
      best = word;
    }
  }
  return best;
}

/** How long the bird seems to think, in seconds, before it types its answer. */
export function thinkTime(depth, random) {
  return AI.minThink + random() * (AI.maxThink - AI.minThink) * (1.15 - depth * 0.35);
}
