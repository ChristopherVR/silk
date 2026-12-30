import { detail } from './paint.ts';

export type Token = 'heart' | 'boot' | 'needle' | 'button' | 'wax' | 'oil' | 'fight' | 'cut' | 'run';

/** The text beside each token carries its meaning, including with the art pack missing. */
export function token(id: Token | `patch_${string}`): HTMLCanvasElement {
  return illustration(id.startsWith('patch_') ? id : 'token_' + id);
}

export function illustration(name: string): HTMLCanvasElement {
  const art = document.createElement('canvas');
  art.width = art.height = 112;
  art.className = 'pic token';
  art.setAttribute('aria-hidden', 'true');
  const c = art.getContext('2d')!;
  c.imageSmoothingQuality = 'high';
  art.hidden = !detail(c, name, 2, 2, 108, 108);
  return art;
}
