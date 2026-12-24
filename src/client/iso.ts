/**
 * The camera. The game is played on a flat floor of x and y; the screen sees that floor turned an
 * eighth and from low down, so rooms are diamonds with a back wall and everybody stands up in them.
 * Only the client knows: north (-y) runs up and to the right, west (-x) up and to the left.
 */
const TURN = Math.SQRT1_2;
/** How flat the floor lies. A circle on it is drawn as an ellipse this much shorter than it is wide. */
export const SQUASH = 0.62;

export const px = (x: number, y: number): number => (x - y) * TURN;
export const py = (x: number, y: number): number => (x + y) * TURN * SQUASH;
/** The floor point, or direction, under a point on the page. */
export function toFloor(sx: number, sy: number): [number, number] {
  const v = sy / SQUASH;
  return [(sx + v) * TURN, (v - sx) * TURN];
}
/** Turn a stick or key direction, where up means up the screen, into a floor direction of the same length. */
export const steer = (mx: number, my: number): [number, number] => [(mx + my) * TURN, (my - mx) * TURN];
/** The angle on the page of a floor direction. */
export const bearing = (dx: number, dy: number): number => Math.atan2(py(dx, dy), px(dx, dy));
/** How far a floor point must move, on both axes, to climb `up` pixels of screen. */
export const climb = (up: number): number => -up / (2 * TURN * SQUASH);
/** For painting straight onto the floor: canvas `transform` arguments. */
export const ONTO_FLOOR = [TURN, TURN * SQUASH, -TURN, TURN * SQUASH, 0, 0] as const;
