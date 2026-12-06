// The dictionary: loads the frequency-ordered word list (game/vendor/words.min.js, a plain
// script that sets window.TAILSPIN_WORDS grouped by first letter and split into three knowledge
// tiers) and answers the questions the rules ask. Everything is tabulated once, at boot.
//
// Tiers let each opponent know only part of the dictionary, so difficulty is real:
//   0 core    the commonest ~6,000 words. Pip the Sparrow knows only these.
//   1 common  the rest of the 25k subtitle list. Mica knows these.
//   2 rare    TWL-only words. Corvus the Raven knows every one.
// The player may always play any word in any tier; only the opponent is limited.
import { SCORING } from './config.js';

/** The hard tail letters, as a Set. */
const HARD_TAILS = new Set(SCORING.hardTails.split(''));

/**
 * Build the word bank from the vendored list:
 *   words      every playable word, as a Set
 *   ordered    every word, commonest first
 *   startsWith letter -> the words starting with it, commonest first
 *   startCount letter -> how many words start with it
 *   known      (letter, depth) -> the words of that tier and stronger starting with it
 *   hardTail   word -> true when its last letter is a hard tail
 *   replyCount (letter, depth) -> how many known words can answer a word ending in it
 */
export function createWordBank() {
  const groups = window.TAILSPIN_WORDS;
  if (groups === undefined || typeof groups !== 'object') throw new Error('Tailspin: the word list did not load');

  const words = new Set();
  const tiers = new Map();
  const ordered = [];
  for (const letter of Object.keys(groups).sort()) {
    // A tier with no words is an empty string, which splits to ['']. Drop blanks so no empty
    // "word" can ever be played or answered.
    const tiersOfLetter = groups[letter].split('|').map((text) => text.split(' ').filter((word) => word.length > 0));
    tiers.set(letter, tiersOfLetter);
    for (const list of tiersOfLetter) for (const word of list) if (!words.has(word)) ordered.push(word);
    for (const list of tiersOfLetter) for (const word of list) words.add(word);
  }

  // startsWith: every word, commonest first (tier 0 first, then 1, then 2).
  const startsWith = new Map();
  const knownCache = new Map();
  const knownList = (letter, depth) => {
    const key = `${letter}:${depth}`;
    let cached = knownCache.get(key);
    if (cached !== undefined) return cached;
    const tiersOfLetter = tiers.get(letter) ?? [[], [], []];
    const limit = Math.min(3, depth + 1);
    const out = [];
    for (let tier = 0; tier < limit; tier += 1) out.push(...tiersOfLetter[tier]);
    knownCache.set(key, out);
    return out;
  };
  for (const letter of tiers.keys()) startsWith.set(letter, knownList(letter, 2));

  const startCount = new Map();
  for (const [letter, list] of startsWith) startCount.set(letter, list.length);

  const hardTail = (word) => HARD_TAILS.has(word[word.length - 1]);
  const known = (letter, depth) => knownList(letter, depth);
  const replyCount = (letter, depth) => knownList(letter, depth).length;

  return { words, ordered, startsWith, startCount, known, replyCount, hardTail, size: words.size };
}

/**
 * Why `word` cannot follow `previous` (or null when it may). The guess arrives lower-cased and
 * trimmed; this is the one place the rules are checked, and the one place a refusal is explained.
 */
export function rejectionReason(bank, word, previous, used) {
  if (word.length === 0) return null;
  if (word.length > 14) return { code: 'long', message: `"${word}" is too long for this dictionary.` };
  if (!/^[a-z]+$/.test(word)) return { code: 'letters', message: 'Letters only: no spaces, numbers or punctuation.' };
  if (word.length < 3) return { code: 'short', message: `"${word}" is too short. Words are 3 letters or more.` };
  if (previous !== null && word[0] !== previous[previous.length - 1]) {
    return { code: 'tail', message: `The tail is ${previous[previous.length - 1].toUpperCase()}. "${word}" starts with ${word[0].toUpperCase()}.` };
  }
  if (!bank.words.has(word)) return { code: 'unknown', message: `"${word}" is not in Tailspin's dictionary. Try a common word.` };
  if (used.has(word)) return { code: 'repeat', message: `"${word}" already flew in this round. No word twice.` };
  return null;
}

/**
 * What a legal word scores. `tailsSeen` is the set of tail letters the flight has already landed
 * on; landing on a fresh one pays, and landing on a hard one pays more. A word that answers a
 * hard tail and leaves another is a Double Spin. Returns the parts, so the screen can show the
 * arithmetic beside the word.
 */
export function scoreWord(bank, word, tailsSeen, answeredHardTail) {
  const length = Math.min(word.length, SCORING.maxLength);
  const tail = word[word.length - 1];
  const freshTail = !tailsSeen.has(tail);
  const hard = bank.hardTail(word);
  const parts = [{ label: `${word.length} letters`, points: length * SCORING.lengthPoint }];
  if (freshTail) parts.push({ label: 'fresh tail', points: SCORING.freshTailPoint });
  if (hard) parts.push({ label: 'hard tail', points: SCORING.hardTailBonus });
  if (answeredHardTail && hard) parts.push({ label: 'DOUBLE SPIN', points: SCORING.doubleSpinBonus });
  const points = parts.reduce((sum, part) => sum + part.points, 0);
  return { points, length, tail, freshTail, hard, parts };
}
