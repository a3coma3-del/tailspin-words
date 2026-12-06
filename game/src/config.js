// Every tuning number, colour and piece of fixed language in one place. The screen is a fixed
// 1280x800 logical table that render.js scales to the window, so no rule depends on screen size.

export const VIEW = { width: 1280, height: 800 };

/** Seconds per tick, so the clock and the bird think at the same rate on any display. */
export const STEP = 1 / 30;

/** How long the player has to answer, in seconds, by difficulty. */
export const CLOCK = { relaxed: 45, sharp: 30, brutal: 18 };

export const DIFFICULTIES = ['relaxed', 'sharp', 'brutal'];

export const DIFFICULTY = {
  relaxed: {
    name: 'Relaxed',
    bird: 'Pip',
    species: 'the Sparrow',
    tagline: 'A slow trickle of everyday words.',
    blurb: 'Commonest words only, friendly tails.',
    clocks: '45',
    depth: 0,
  },
  sharp: {
    name: 'Sharp',
    bird: 'Mica',
    species: 'the Magpie',
    tagline: 'Shiny words and tighter turns.',
    blurb: 'The whole everyday list, tight tails.',
    clocks: '30',
    depth: 1,
  },
  brutal: {
    name: 'Brutal',
    bird: 'Corvus',
    species: 'the Raven',
    tagline: 'Every word in the book, no mercy.',
    blurb: 'Every obscure word, plays to strand.',
    clocks: '18',
    depth: 2,
  },
};

/** A match is best of three rounds. A round ends when one side reaches `target` points,
 * or when one side cannot answer the tail it is handed. */
export const MATCH = { rounds: 3, wins: 2, target: 40 };

/**
 * Scoring. A word scores one point a letter (up to maxLength), plus the hard-tail bonus when it
 * lands on a rare tail, plus a Double Spin when it answers one hard tail with another.
 */
export const SCORING = {
  lengthPoint: 1,
  maxLength: 10,
  /** Landing on a tail the flight has not used yet. */
  freshTailPoint: 2,
  hardTailBonus: 4,
  doubleSpinBonus: 4,
  /** The tails that are hard to answer: few words in the list start with them. */
  hardTails: 'jkquvxyz',
  /** Bailing out of a turn hands the points to the bird and keeps the tail. */
  bailCost: 3,
  /** Running the clock out is worse than bailing. */
  timeoutCost: 4,
};

export const AI = {
  /** Seconds it seems to think before answering. */
  minThink: 0.8,
  maxThink: 1.9,
  /** How many of its words it weighs at a turn. */
  sample: 40,
  /** The randomness in its choice: lower at higher knowledge depth. */
  noise: 9,
};

/** The words a round can open with; their tails are all easy to answer. */
export const LAUNCH_WORDS = [
  'amber', 'anchor', 'beacon', 'cedar', 'comet', 'coral', 'dawn', 'delta', 'ember',
  'fern', 'glade', 'harbor', 'indigo', 'juniper', 'lantern', 'lumen', 'maple', 'meadow',
  'nectar', 'orbit', 'pebble', 'quill', 'raven', 'reef', 'ripple', 'river', 'saddle',
  'saffron', 'sail', 'silver', 'sparrow', 'summit', 'thistle', 'thunder', 'timber',
  'valley', 'velvet', 'willow', 'winter', 'zephyr',
];

export const PALETTE = {
  ink: '#f6f2e7',
  inkDim: '#9fabc4',
  inkFaint: '#5e6a84',
  backdrop: '#070c18',
  backdrop2: '#101a30',
  panel: '#101829',
  panelHi: '#16213a',
  edge: '#243256',
  edgeHi: '#3a4d7a',
  player: '#5ce6c1',
  playerDeep: '#0f3830',
  /** Ink for text set on a filled player-coloured button. */
  playerInk: '#04120e',
  playerGlow: 'rgba(92, 230, 193, 0.18)',
  ai: '#ff9b6a',
  aiDeep: '#3d2318',
  aiGlow: 'rgba(255, 155, 106, 0.16)',
  gold: '#f3c24f',
  goldDeep: '#3c2f10',
  good: '#86e88f',
  danger: '#ff6275',
  violet: '#b58cf2',
  rail: '#0d1526',
  white: '#ffffff',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_MONO = '"Cascadia Mono", Consolas, "Segoe UI Mono", monospace';

/** localStorage key for the record (matches played, matches won, best round). */
export const STORE = { record: 'tailspin.record' };
