import { sceneAt } from '../sim/story.ts';
import { audience, call, commission, oath } from './stage/court.ts';
import { closing, farewell, released, threshold } from './stage/ending.ts';
import { type CastMember, Shot } from './stage/plan.ts';
import { waking, workshop } from './stage/workshop.ts';

/** Expose 24 drawings per second, restarting on the first tick of every
 * cut. Sample by story time so a rewind or slow device sees the same pose.
 * The last camera moves meet the live player at the full simulation rate. */
export function exposure(scene: { id: string; t: number }) {
  const { id, t } = scene;
  const at = sceneAt(id, t);
  const art = at.card.art;
  if (art === 'title' || ((art === 'velvet' || art === 'lamp') && at.ticks - at.t <= 72)) return scene;
  const first = Math.ceil(Math.floor(at.t * 2 / 5) * 5 / 2);
  return { id, t: t - at.t + first };
}

/** A performance and its replay use the very same blocking and game renderer.
 * Sampling a scene never moves a real player or advances a combat timer. */
export function direct(scene: { id: string; t: number }, party: readonly CastMember[], calm: boolean, flags: readonly string[] = []): Shot {
  const shot = new Shot(scene.id, scene.t, party, calm);
  if (shot.first.endsWith('_end')) {
    farewell(shot);
    return shot;
  }
  switch (scene.id) {
    case 'intro':
      switch (shot.at.card.art) {
        case 'shroud': case 'machine': commission(shot); break;
        case 'oath': oath(shot); break;
        case 'lamp': case 'title': waking(shot); break;
        default: workshop(shot);
      }
      break;
    case 'advice': call(shot); break;
    case 'audience': audience(shot); break;
    case 'door': threshold(shot); break;
    case 'ending': case 'truth': closing(shot); break;
    default: released(shot, flags);
  }
  return shot;
}
