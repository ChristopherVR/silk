import { BOSSES } from '../sim/enemies/bosses/index.ts';
import { patchFlag, patchOf } from '../sim/patches.ts';
import { snagFlag, snagPrize } from '../sim/snags.ts';
import type { BossKind, Difficulty, Player } from '../sim/types.ts';
import { isVoyage, STOPS, stopOf } from '../sim/voyage.ts';
import type { Zone } from '../sim/zone.ts';
import { illustration, token } from './art/tokens.ts';
import { COLOURS, routeChoices, type Guide, type GuideBook } from './guide.ts';
import type { View } from './session.ts';
import { button, el } from './ui.ts';

/** Snapshot at pause time. No extra prompts while somebody is fighting. */
export function progress(z: Zone, v: View, guide?: Guide): HTMLElement {
  const won = COLOURS.filter(k => v.flags.includes(`thread:${k}`));
  const snags = z.snags ?? [];
  const done = snags.filter(s => v.flags.includes(snagFlag(s))).length;
  const title = v.fight === 'active' ? BOSSES[v.arena as BossKind]?.name ?? z.name : z.name;
  const pins = el('div', 'pins', '', ...COLOURS.map(k => el('i', k + (won.includes(k) ? ' won' : ''))));
  const notes = isVoyage(z.id)
    ? el('div', 'milestones', '', el('span', '', `Steamer Trunk  ·  Stop ${stopOf(z.id) + 1} of ${STOPS}`))
    : el('div', 'milestones', '', pins, el('span', '', `Threads  ${won.length} / 4`));
  if (snags.length) notes.append(el('span', '', `Snags  ${done} / ${snags.length}`));
  const page = el('div', 'progress', '', el('b', '', title), notes);
  if (guide) page.append(el('span', 'guidance', [guide.title, guide.action].join('  ·  ')));
  return page;
}

/** Map controls belong to the local screen. Keep the picture and its legend in sync. */
export function routeList(z: Zone, v: View, me: Player, mine: number[], difficulty: Difficulty, book: GuideBook, choose: (id?: string) => void): HTMLElement | undefined {
  const choices = routeChoices(z, v, me, mine);
  if (!choices.length) return;
  const side = el('div', 'routes');
  side.setAttribute('role', 'group');
  side.setAttribute('aria-label', 'Choose a route for the gold stitches');
  const add = (id: string, title: string, sub: string, art: Node, done = false) => {
    const label = el('span', '', '', el('b', '', title), el('small', '', sub));
    const b = button('', 'route', () => choose(id || undefined), art, label);
    b.disabled = done;
    b.dataset.route = id;
    b.setAttribute('aria-pressed', String((book.following ?? '') === id));
    side.append(b);
  };
  const tasks = choices.filter(o => o.snag).length;
  const n = choices.filter(o => o.snag && o.done).length;
  const patch = patchOf(z.id);
  const earned = patch && v.flags.includes(patchFlag(z.id));
  const hint = !patch || earned ? 'snags undone' : 'snags for a patch';
  if (isVoyage(z.id)) add('', 'Voyage route', `Stop ${stopOf(z.id) + 1} of ${STOPS}`, illustration('trunk'));
  else add('', 'Story route', tasks ? `${n} of ${tasks} ${hint}` : 'Follow the story', token(earned ? `patch_${z.id}` : 'needle'));
  for (const { id, title, action, snag, done, visit, trip } of choices) {
    if (snag) {
      const type = { fight: 'Patrol', cut: 'Bows', run: 'Race' }[snag.kind];
      const prize = snagPrize(snag, difficulty, v.loop);
      const bonus = snag.kind === 'run' ? '–' + snagPrize(snag, difficulty, v.loop, true) : '';
      const sub = done ? '✓  Complete' : `${type}  ·  ${prize}${bonus} buttons`;
      add(id, title, sub, token(snag.kind), done);
    } else if (trip) {
      add(id, title, trip.note, illustration(trip.icon));
    } else if (visit) {
      add(id, title, action, token(id === 'npc:iron' ? 'wax' : id === 'npc:specs' ? 'heart' : 'button'));
    } else {
      add(id, title, action, el('i', 'silk-sample ' + id));
    }
  }
  return side;
}
