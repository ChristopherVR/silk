type Film = { id: string; title: string; zone: string; keeper?: string };
export const FILMS: Film[] = [
  { id: 'intro', title: 'The Seamstress', zone: 'drawer' },
  { id: 'advice', title: 'Auntie’s call', zone: 'drawer' },
  { id: 'audience', title: 'Baron Pincushion', zone: 'drawer' },
  { id: 'red', title: 'The red thread', zone: 'drawer', keeper: 'baron' },
  { id: 'blue', title: 'The blue thread', zone: 'laundry', keeper: 'mangle' },
  { id: 'gold', title: 'The gold thread', zone: 'pantry', keeper: 'kettle' },
  { id: 'green', title: 'The green thread', zone: 'attic', keeper: 'jack' },
  { id: 'silver', title: 'A scrap of paper', zone: 'floor', keeper: 'mothking' },
  { id: 'door', title: 'The last door', zone: 'machine' },
  { id: 'ending', title: 'A quiet house', zone: 'machine' },
  { id: 'truth', title: 'Home by spring', zone: 'machine' },
];

/** Old saves remember the scrapbook across tellings, even where a film was added later. */
export function availableFilms(flags: readonly string[]): Film[] {
  const has = (flag: string) => flags.includes(flag);
  return FILMS.filter(({ id, keeper }) => {
    if (id === 'intro' || id === 'advice' || id === 'audience') return true;
    if (has('seen:' + id)) return true;
    if (keeper) return has('thread:' + id) || has('book:' + keeper);
    if (id === 'door') return has('ended');
    if (id === 'truth') return has('truth');
    return id === 'ending' && has('ended') && !has('truth');
  });
}
