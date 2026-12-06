// The record kept between visits (localStorage, this browser only): matches played and won, rounds
// won, and the best round score. Every access is guarded, so a private window or a blocked store
// just means an empty record rather than a broken game.
import { STORE } from './config.js';

const EMPTY = { played: 0, matchesWon: 0, roundsWon: 0, bestRound: 0 };

export function readRecord() {
  try {
    const raw = window.localStorage.getItem(STORE.record);
    if (raw === null) return { ...EMPTY };
    const parsed = JSON.parse(raw);
    return {
      played: Number(parsed.played) || 0,
      matchesWon: Number(parsed.matchesWon) || 0,
      roundsWon: Number(parsed.roundsWon) || 0,
      bestRound: Number(parsed.bestRound) || 0,
    };
  } catch {
    return { ...EMPTY };
  }
}

export function writeRecord(record) {
  try {
    window.localStorage.setItem(STORE.record, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}
