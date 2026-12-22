// ABOUTME: Pushes marks that would cover each other just far enough apart to see and point at every one.
// ABOUTME: Used for small states on the map and for countries with the same counts on the scatter.
import type { Placement } from './placement.ts';

/** Moves the placements themselves. Marks on exactly the same spot start by fanning out in a circle. */
export function spreadApart(places: Placement[], distance: number, rounds: number) {
  fanOut(places);
  for (let round = 0; round < rounds; round++) {
    places.forEach((a, i) => {
      for (const b of places.slice(i + 1)) {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const gap = Math.hypot(dx, dy);
        if (gap >= distance) continue;
        const push = (distance - gap) / 2 / gap;
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    });
  }
}

function fanOut(places: Placement[]) {
  const sameSpot = Map.groupBy(places, ({ x, y }) => `${x} ${y}`);
  for (const group of sameSpot.values()) {
    if (group.length === 1) continue;
    group.forEach((place, i) => {
      const angle = (i / group.length) * 2 * Math.PI;
      place.x += Math.cos(angle) * 0.1;
      place.y += Math.sin(angle) * 0.1;
    });
  }
}
