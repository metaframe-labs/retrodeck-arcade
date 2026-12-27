/** Room for one line of score above the game, in canvas units (the canvas is 320 wide). */
export const SCORE_LINE = 40;
export const FIELD_W = 320;
export const FIELD_MIN_H = 240;

/** Height of the playing field. Tall games read it live; it changes only when a game is started. */
export let ARENA_H = FIELD_MIN_H;

/** Games whose field really grows with the LCD. */
const TALL = new Set([
  'snake-3310', 'space-impact', 'cyber-breakout', 'dino-runner', 'piano-tiles', 'tron-cycles', 'tank-1990', 'bomberman-dx',
  'brick-racing', 'pong-dx', 'heli-rescue', 'space-invaders', 'rapid-roll',
]);

/** Boards with empty sides: the width they need, so the rest can be used to draw them larger. */
const BOARD_WIDTH: Record<string, number> = {
  'tetris-brick': 220, 'match-3': 200, 'checkers-dx': 200, 'sudoku-mini': 200, 'tic-tac-toe': 200, 'connect-4': 210, 'puzzle-15': 218,
  'simon-memory': 200, 'retro-2048': 220, 'blackjack-21': 260, 'minesweeper-dx': 268,
};

/** `room` is what the LCD leaves under the score line. Call before the game is created. */
export function startField(cartId: string, room: number) {
  // Whole 16-unit cells, as the snake moves on them.
  ARENA_H = TALL.has(cartId) ? Math.max(FIELD_MIN_H, Math.floor(room / 16) * 16) : FIELD_MIN_H;
}

export const boardZoom = (cartId: string, room: number) =>
  BOARD_WIDTH[cartId] ? Math.max(1, Math.min(room / FIELD_MIN_H, FIELD_W / BOARD_WIDTH[cartId])) : 1;
