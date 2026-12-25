import { PACKS, type PackInfo } from '../sim/packs.ts';
import { sheet } from './menus.ts';
import { addPack, removePack } from './packs.ts';
import { packsOn, switchPack } from './saves.ts';
import { button, el } from './ui.ts';

const count = (n: number, one: string) => (n ? [`${n} ${one}${n > 1 ? 's' : ''}`] : []);
const adds = ({ adds: a }: PackInfo) =>
  [...count(a.places, 'place'), ...count(a.bosses, 'boss').map((t) => t.replace('bosss', 'bosses')), ...count(a.mobs, 'regular'), ...count(a.weapons, 'weapon'), ...count(a.charms, 'charm'), ...count(a.curios, 'curio'), ...count(a.sounds, 'sound')].join(', ');

/** Expansions and mods: what is here, what is switched on, and a way to add one. */
export function openExtras(host: HTMLElement): void {
  const list = el('div', 'list extras');
  const trouble = el('ul', 'trouble');
  trouble.setAttribute('role', 'alert');
  const row = (p: PackInfo) => {
    const b = button('', 'opt', () => {
      switchPack(p.id, !packsOn().includes(p.id));
      show();
    }, el('span', '', '', el('b', '', p.name), el('small', '', p.says), el('small', 'fine', `${adds(p)}.  Version ${p.version}, by ${p.by}.${p.from === 'yours' ? '  Couch play only.' : ''}`)), el('em'));
    const show = () => {
      const on = packsOn().includes(p.id);
      b.setAttribute('aria-pressed', String(on));
      b.lastElementChild!.textContent = on ? 'On' : 'Off';
    };
    show();
    if (p.from === 'house') return b;
    return el('div', 'mine', '', b, button('Take out', '', () => void removePack(p.id)));
  };
  const fill = () => {
    const some = (kind: PackInfo['kind'], title: string) => {
      const all = PACKS.filter((p) => p.kind === kind);
      return all.length ? [el('h3', '', title), ...all.map(row)] : [];
    };
    list.replaceChildren(...some('expansion', 'Expansions'), ...some('mod', 'Mods'));
    if (!PACKS.length) list.append(el('p', 'hint', 'Nothing here yet.'));
  };
  fill();

  const file = el('input');
  Object.assign(file, { type: 'file', accept: '.json,application/json', hidden: true });
  file.onchange = async () => {
    const picked = file.files?.[0];
    if (!picked) return;
    const { added, problems } = await addPack(picked);
    file.value = '';
    trouble.replaceChildren(...problems.slice(0, 6).map((p) => el('li', '', p)), ...(problems.length > 6 ? [el('li', '', `and ${problems.length - 6} more`)] : []));
    if (added) fill();
  };
  sheet(host, 'Extras', [
    el('p', 'hint', 'Changes count from the next time you start playing. Anything you earn from a pack is kept for when it is on again.'),
    list, trouble, file, button('Add a mod from a file', '', () => file.click()),
  ]);
}
