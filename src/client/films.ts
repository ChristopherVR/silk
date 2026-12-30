import { sceneTicks } from '../sim/story.ts';
import { assetUrl } from './files.ts';
import { FILMS, availableFilms } from './programme.ts';
import { button, closeScreen, el, openScreen, refocus } from './ui.ts';

export interface Screening {
  id: string;
  zone: string;
  t: number;
  length: number;
  paused: boolean;
  close: () => void;
}

const duration = (ticks: number) => {
  const s = Math.ceil(ticks / 60);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

/** Keep the title's choices and the gallery's scroll position beneath a film. */
export function openFilms(menu: HTMLElement, flags: string[], show: (film: Screening | null) => void): void {
  const films = availableFilms(flags);
  const grid = el('div', 'film-grid');
  const exit = () => {
    closeScreen(gallery);
    gallery.remove();
    menu.querySelector<HTMLButtonElement>('.films')?.focus({ preventScroll: true });
  };
  const note = el('p', 'hint', films.length === FILMS.length ? 'The complete collection' : 'More films appear as you play.');
  const gallery = el('div', 'veil', '', el('div', 'card film-room', '', el('h2', '', 'Films'), note, grid,
    button('Back to title', 'main', exit)));
  for (const { id, title, zone } of films) {
    const length = sceneTicks(id);
    const print = el('img');
    print.src = assetUrl('art/film-' + id + '.webp');
    print.alt = '';
    const tile = button('', 'film-tile', () => {
      const close = () => {
        show(null);
        menu.hidden = gallery.hidden = false;
        closeScreen(controls);
        controls.remove();
        refocus(tile);
      };
      const film: Screening = { id, zone, t: 0, length, paused: false, close };
      const toggle = button('Pause', '', () => {
        film.paused = !film.paused;
        toggle.textContent = film.paused ? 'Resume' : 'Pause';
      });
      const controls = el('div', 'film-controls', '', toggle, button('Back to films', '', close));
      document.body.append(controls);
      menu.hidden = gallery.hidden = true;
      openScreen(controls, close, toggle);
      show(film);
    }, print, el('span', '', title), el('small', '', duration(length)));
    tile.setAttribute('aria-label', 'Play ' + title);
    grid.append(tile);
  }
  document.body.append(gallery);
  openScreen(gallery, exit);
}
