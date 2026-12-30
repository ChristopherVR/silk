/** The portable edition keeps each recording and painting as inert data in the page.
 * A hosted build requests the same file next to the game, even under a subdirectory. */
export function assetUrl(path: string): string {
  if (import.meta.env.MODE === 'artifact') {
    const embedded = document.getElementById('silk-file/' + path)?.textContent;
    if (embedded) return embedded;
  }
  return import.meta.env.BASE_URL + path;
}
