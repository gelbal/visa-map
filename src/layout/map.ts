// ABOUTME: Places countries where they are on the map, seen through a camera on one region.
// ABOUTME: Nudges the dots of small neighbouring states apart so each one can be seen and picked.
import type { Camera, WorldMap } from '../geometry/world.ts';
import type { Placement } from './placement.ts';
import { spreadApart } from './spread.ts';

const NUDGE_ROUNDS = 60;
/** Distance between two dots, in dot radii. */
const DOT_SPACING = 1.9;

export function layMap(world: WorldMap, camera: Camera): Placement[] {
  const dotScale = Math.sqrt(camera.zoom);
  const dotRadius = world.dotRadius * dotScale;
  // A country whose outline would cover less than a third of a dot is easier to see as a dot.
  const smallestOutline = (Math.PI * dotRadius ** 2) / 3;

  const placements = world.shapes.map(({ centre: [x, y], outline, area }) => {
    const asDot = !outline || area * camera.zoom ** 2 < smallestOutline;
    const scale = asDot ? dotScale : camera.zoom;
    return {
      x: x * camera.zoom + camera.x,
      y: y * camera.zoom + camera.y,
      scaleX: scale,
      scaleY: scale,
      tileness: 0,
      asDot,
    };
  });
  spreadApart(placements.filter((place) => place.asDot), dotRadius * DOT_SPACING, NUDGE_ROUNDS);
  return placements;
}
