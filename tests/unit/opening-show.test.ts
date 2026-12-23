// ABOUTME: Tests when the first screen moves on by itself, when it waits, and how it ends.
// ABOUTME: Each step runs the show the way a component's effect does: again after every change.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_HOLD, HOLD, OpeningShow } from '../../src/scene/opening-show.svelte.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function wait(show: OpeningShow, ms: number) {
  const stop = show.run();
  vi.advanceTimersByTime(ms);
  stop?.();
}

function started() {
  const show = new OpeningShow();
  show.start();
  return show;
}

describe('OpeningShow', () => {
  it('rests on the first picture until it is started', () => {
    const show = new OpeningShow();
    wait(show, 60_000);
    expect(show).toMatchObject({ picture: 'doors', isPlaying: false, isGliding: false });
  });

  it('goes through every picture once and comes to rest on the first', () => {
    const show = started();
    wait(show, FIRST_HOLD - 1);
    expect(show.picture).toBe('doors');
    wait(show, FIRST_HOLD);
    const seen = [show.picture];
    for (let i = 0; i < 2; i++) {
      wait(show, HOLD);
      seen.push(show.picture);
    }
    expect(seen).toEqual(['people', 'groups', 'doors']);
    wait(show, 60_000);
    expect(show).toMatchObject({ picture: 'doors', isPlaying: false });
  });

  it('is still playing while the last move runs, so that move is as slow as the others', () => {
    const show = started();
    wait(show, FIRST_HOLD);
    for (let i = 0; i < 2; i++) wait(show, HOLD);
    expect(show).toMatchObject({ picture: 'doors', isPlaying: true, isGliding: true });
  });

  it('waits while the reader is busy, and gives the picture its full time afterwards', () => {
    const show = started();
    wait(show, FIRST_HOLD - 1);
    show.isFree = false;
    wait(show, 60_000);
    expect(show.picture).toBe('doors');
    show.isFree = true;
    wait(show, FIRST_HOLD - 1);
    expect(show.picture).toBe('doors');
    wait(show, FIRST_HOLD);
    expect(show.picture).toBe('people');
  });

  it('stops at once when it is paused, also in the middle of a move', () => {
    const show = started();
    wait(show, FIRST_HOLD);
    expect(show.isGliding).toBe(true);
    show.toggle();
    expect(show).toMatchObject({ picture: 'people', isPlaying: false, isGliding: false });
    wait(show, 60_000);
    expect(show.picture).toBe('people');
  });

  it('can be paused twice', () => {
    const show = started();
    show.pause();
    show.pause();
    expect(show).toMatchObject({ picture: 'doors', isPlaying: false });
  });

  it('shows the next picture as soon as it is played, from any picture', () => {
    const show = new OpeningShow();
    show.toggle();
    expect(show).toMatchObject({ picture: 'people', isPlaying: true, isGliding: true });
    show.choose('groups');
    show.toggle();
    expect(show).toMatchObject({ picture: 'doors', isPlaying: true });
  });

  it('goes round again when it is played after it has ended', () => {
    const show = started();
    wait(show, FIRST_HOLD);
    for (let i = 0; i < 2; i++) wait(show, HOLD);
    wait(show, HOLD);
    expect(show.isPlaying).toBe(false);
    show.toggle();
    expect(show.picture).toBe('people');
    wait(show, HOLD);
    expect(show).toMatchObject({ picture: 'groups', isPlaying: true });
  });

  it('stays on the picture that the reader chooses, and moves there', () => {
    const show = started();
    show.choose('groups');
    expect(show).toMatchObject({ picture: 'groups', isPlaying: false, isGliding: true });
    wait(show, 60_000);
    expect(show.picture).toBe('groups');
  });
});
