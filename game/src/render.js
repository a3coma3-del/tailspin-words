// Drawing only: the game's state in, pixels out. It composes the screen modules (title, how-to-play,
// play, round break, match end) and returns where the clickable things landed, so main.js can hit-
// test a click against the same layout the frame was drawn with.
import { createPainter } from './paint.js';
import { drawTitle } from './titlescreen.js';
import { drawHowTo } from './howto.js';
import { drawPlay } from './playscreen.js';
import { drawRoundBreak, drawMatchEnd, drawPaused } from './screens.js';

export const SCREEN = {
  TITLE: 'title',
  HOW_TO: 'howTo',
  PLAY: 'play',
  ROUND_BREAK: 'roundBreak',
  MATCH_END: 'matchEnd',
  PAUSED: 'paused',
};

/**
 * Create the renderer for `canvas`. draw(screen, view) paints one frame and returns the layout's
 * hit regions: { buttons: [{key, ...rect}], cards?: [{key, ...rect}] } for screens that have them.
 */
export function createRenderer(canvas) {
  const painter = createPainter(canvas);
  return {
    toLogical: painter.toLogical,
    hit: painter.hit,
    draw(screen, view) {
      switch (screen) {
        case SCREEN.TITLE: {
          const { cards, start, rules } = drawTitle(painter, view);
          return { buttons: [{ ...start, key: 'start' }, { ...rules, key: 'rules' }], cards };
        }
        case SCREEN.HOW_TO: {
          const { back } = drawHowTo(painter, view);
          return { buttons: [{ ...back, key: 'back' }], cards: [] };
        }
        case SCREEN.PLAY:
          return { buttons: [], cards: [], ...drawPlay(painter, view) };
        case SCREEN.ROUND_BREAK:
          return { buttons: drawRoundBreak(painter, view), cards: [] };
        case SCREEN.MATCH_END:
          return { buttons: drawMatchEnd(painter, view), cards: [] };
        case SCREEN.PAUSED:
          return { buttons: drawPaused(painter, view), cards: [] };
        default:
          return { buttons: [], cards: [] };
      }
    },
  };
}
