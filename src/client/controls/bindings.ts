import { Btn } from '../../sim/types.ts';
import { store } from '../store.ts';

/**
 * What every key and button does. One list of actions; three layouts of them, one for each way of
 * holding the game; and whatever the player has changed, kept in this browser.
 *
 * A code is a keyboard code ('KeyJ'), a mouse button ('Mouse0'), a turn of the wheel ('WheelUp') or
 * a pad button in standard order ('b0').
 */
export type Layout = 'keys' | 'keys2' | 'pad';
export const LAYOUTS: { id: Layout; name: string }[] = [{ id: 'keys', name: 'Keyboard and mouse' }, { id: 'keys2', name: 'Second keyboard' }, { id: 'pad', name: 'Controller' }];

/** `floor` and `stage` actions never apply at once, so they may share a key. */
type Where = 'both' | 'floor' | 'stage';
interface Action {
  does: string;
  group: 'Moving' | 'Fighting' | 'Helping' | 'Looking' | 'Menus';
  /** What the server is told. Without one, it is this browser's business only. */
  bit?: number;
  where?: Where;
  keys: string[];
  keys2: string[];
  pad: string[];
  /** Not a thing you can press on a pad: the stick does it. */
  stick?: true;
}
const define = <T extends Record<string, Action>>(t: T) => t;
export const ACTIONS = define({
  up: { does: 'Up', group: 'Moving', keys: ['KeyW'], keys2: ['ArrowUp'], pad: [], stick: true },
  down: { does: 'Down', group: 'Moving', keys: ['KeyS'], keys2: ['ArrowDown'], pad: [], stick: true },
  left: { does: 'Left', group: 'Moving', keys: ['KeyA'], keys2: ['ArrowLeft'], pad: [], stick: true },
  right: { does: 'Right', group: 'Moving', keys: ['KeyD'], keys2: ['ArrowRight'], pad: [], stick: true },
  dodge: { does: 'Roll (keep holding to sprint)', group: 'Moving', bit: Btn.Dodge, where: 'floor', keys: ['Space'], keys2: ['Numpad0'], pad: ['b0'] },
  jump: { does: 'Jump (hold for higher, with Down to drop)', group: 'Moving', bit: Btn.Jump, where: 'stage', keys: ['Space'], keys2: ['Numpad0'], pad: ['b0'] },
  dash: { does: 'Dash', group: 'Moving', bit: Btn.Dodge, where: 'stage', keys: ['ShiftLeft'], keys2: ['NumpadDecimal'], pad: ['b4'] },
  attack: { does: 'Attack', group: 'Fighting', bit: Btn.Attack, keys: ['Mouse0', 'KeyJ'], keys2: ['Numpad1'], pad: ['b2'] },
  heavy: { does: 'Heavy attack (hold to wind it up)', group: 'Fighting', bit: Btn.Heavy, keys: ['Mouse2', 'KeyK'], keys2: ['Numpad2'], pad: ['b3'] },
  parry: { does: 'Parry anything pink', group: 'Fighting', bit: Btn.Parry, keys: ['KeyQ'], keys2: ['Numpad3'], pad: ['b5'] },
  special: { does: 'Special', group: 'Fighting', bit: Btn.Special, keys: ['KeyF'], keys2: ['Numpad6'], pad: ['b7'] },
  thread: { does: 'Thread: pull tight with a friend, or throw it with Attack', group: 'Fighting', bit: Btn.Thread, where: 'floor', keys: ['ShiftLeft'], keys2: ['NumpadDecimal'], pad: ['b4'] },
  heal: { does: 'Drink oil', group: 'Helping', bit: Btn.Heal, keys: ['KeyR'], keys2: ['Numpad4'], pad: ['b1'] },
  item: { does: 'Use item', group: 'Helping', bit: Btn.Item, keys: ['KeyG'], keys2: ['Numpad7'], pad: ['b12'] },
  interact: { does: 'Rest, talk, open, help a friend', group: 'Helping', bit: Btn.Interact, keys: ['KeyE'], keys2: ['Numpad5'], pad: ['b6', 'b13'] },
  lock: { does: 'Lock on, or let go', group: 'Looking', keys: ['Mouse1', 'KeyT'], keys2: ['Numpad8'], pad: ['b11'] },
  next: { does: 'Lock on to the next one', group: 'Looking', keys: ['WheelDown', 'KeyX'], keys2: ['NumpadAdd'], pad: ['b15'] },
  prev: { does: 'Lock on to the one before', group: 'Looking', keys: ['WheelUp', 'KeyZ'], keys2: ['NumpadSubtract'], pad: [] },
  map: { does: 'Map', group: 'Looking', keys: ['KeyM'], keys2: ['NumpadDivide'], pad: ['b14'] },
  kit: { does: 'Kit', group: 'Menus', keys: ['Tab'], keys2: ['Numpad9'], pad: ['b8'] },
  pause: { does: 'Pause and settings', group: 'Menus', keys: ['Escape'], keys2: [], pad: ['b9'] },
  mute: { does: 'Sound on or off', group: 'Menus', keys: ['KeyN'], keys2: [], pad: [] },
} satisfies Record<string, Action>);
export type ActionId = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];
export const actionOf = (id: ActionId): Action => ACTIONS[id];
/** Two keys each is plenty, and keeps the page readable. */
export const SLOTS = 2;

type Board = Record<ActionId, string[]>;
const KEY = 'silk:controls';
const CODE = /^[A-Za-z]{1,16}\d{0,2}$|^b(\d|1[0-6])$/;
export const defaults = (l: Layout): Board => Object.fromEntries(ACTION_IDS.map((id) => [id, [...ACTIONS[id][l]]])) as Board;

/** Whatever was saved, laid over the defaults, so that a new action always has a key. */
export function readBoards(raw: unknown): Record<Layout, Board> {
  const out = { keys: defaults('keys'), keys2: defaults('keys2'), pad: defaults('pad') };
  if (!raw || typeof raw !== 'object') return out;
  for (const { id: l } of LAYOUTS) {
    const saved = (raw as Record<string, unknown>)[l];
    if (!saved || typeof saved !== 'object') continue;
    for (const id of ACTION_IDS) {
      const codes = (saved as Record<string, unknown>)[id];
      if (Array.isArray(codes)) out[l][id] = [...new Set(codes.filter((c): c is string => typeof c === 'string' && CODE.test(c)))].slice(0, SLOTS);
    }
  }
  return out;
}
function load(): Record<Layout, Board> {
  try {
    return readBoards(JSON.parse(store.get(KEY) ?? 'null'));
  } catch {
    return readBoards(null);
  }
}
const boards = load();
/** Only what differs from the defaults is kept, so that better defaults reach everybody else. */
function save(): void {
  const changed = LAYOUTS.map(({ id: l }) => {
    const was = defaults(l);
    return [l, Object.fromEntries(ACTION_IDS.filter((id) => boards[l][id].join() !== was[id].join()).map((id) => [id, boards[l][id]]))];
  });
  store.set(KEY, JSON.stringify(Object.fromEntries(changed)));
}

export const codesFor = (l: Layout, id: ActionId): readonly string[] => boards[l][id];
const together = (a: ActionId, b: ActionId) => {
  const [x, y] = [actionOf(a).where ?? 'both', actionOf(b).where ?? 'both'];
  return x === 'both' || y === 'both' || x === y;
};

/** Put a code on an action. If something else was using it, that takes the old one in exchange. Returns who had to move. */
export function bind(l: Layout, id: ActionId, slot: number, code: string): ActionId[] {
  const board = boards[l];
  const old = board[id][slot];
  const moved: ActionId[] = [];
  if (old === code) return moved;
  // Already its other key: nothing to give anybody.
  board[id] = board[id].filter((c) => c !== code);
  for (const other of ACTION_IDS) {
    if (other === id || !board[other].includes(code) || !together(id, other)) continue;
    const swap = old && !board[other].includes(old) ? [old] : [];
    board[other] = board[other].flatMap((c) => (c === code ? swap : [c]));
    moved.push(other);
  }
  if (slot < board[id].length) board[id][slot] = code;
  else board[id].push(code);
  save();
  return moved;
}
export function clear(l: Layout, id: ActionId, slot: number): void {
  boards[l][id].splice(slot, 1);
  save();
}
export function reset(l: Layout): void {
  boards[l] = defaults(l);
  save();
}
/** Things nobody can play without, that have lost their last key. */
export const missing = (l: Layout): ActionId[] => ACTION_IDS.filter((id) => {
  const a = actionOf(id);
  return !boards[l][id].length && !(l === 'pad' && a.stick) && a[l].length > 0 && id !== 'pause' && id !== 'mute';
});
