/** Only two standalone illustrations sit alongside the live character rigs.
 * Everything else here is an early painting for the studio's contact sheet. */
export const inGame = ['wordmark', 'auntie'] as const;
export const archive = [
  'atelier', 'lane', 'lamplight', 'road', 'homecoming', 'stitchwork', 'farewell', 'postscript', 'notepaper', 'midnight',
  'locksmith', 'command', 'oath', 'waking', 'warning', 'velvet', 'undone', 'spring',
  'keyhole', 'goldpath', 'dearie',
  'hearth', 'rinsed', 'rinse', 'cooled', 'steam', 'jackbox', 'toybox', 'regret', 'scrap',
  'coverlet', 'pardon', 'silence', 'stitch', 'daylight', 'threshold', 'encore',
] as const;
export const plates = [...inGame, ...archive] as const;
