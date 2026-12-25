import { Btn, type Enemy, type Player } from '../sim/types.ts';

const REACH = 340;
const STRIKES = Btn.Attack | Btn.Heavy | Btn.Special | Btn.Item | Btn.Thread;
type Spot = { x: number; y: number };
/**
 * A thumb cannot point, so a blow turns to the nearest enemy, or whichever one the stick leans towards.
 * With nobody about it goes for `oddments`: the parts of a puzzle, or a loose wall, within arm's length.
 * Everything here is in floor directions. Nothing is changed while no attack is pressed.
 */
export function autoAim(p: Pick<Player, 'x' | 'y'>, enemies: Pick<Enemy, 'x' | 'y' | 'hp'>[], i: { mx: number; my: number; buttons: number }, oddments: Spot[] = []): { ax: number; ay: number } {
  let aim = { ax: 0, ay: 0 };
  if (!(i.buttons & STRIKES)) return aim;
  const reach = i.buttons & (Btn.Thread | Btn.Item) ? REACH * 1.6 : REACH;
  const lean = Math.hypot(i.mx, i.my);
  let best = Infinity;
  const consider = (o: Spot, far: number) => {
    const [dx, dy] = [o.x - p.x, o.y - p.y];
    const d = Math.hypot(dx, dy);
    if (d < 1 || d > far) return;
    const towards = lean > 0.3 ? (dx * i.mx + dy * i.my) / (d * lean) : 1;
    // Swinging while running away means running away.
    if (towards < -0.2) return;
    const score = d * (1.6 - 0.6 * towards);
    if (score < best) {
      best = score;
      aim = { ax: dx / d, ay: dy / d };
    }
  };
  for (const e of enemies) if (e.hp > 0) consider(e, reach);
  if (best === Infinity) for (const o of oddments) consider(o, 170);
  return aim;
}
