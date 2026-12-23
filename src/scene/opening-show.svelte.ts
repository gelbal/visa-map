// ABOUTME: Shows the pictures of the first screen one after another, once, and comes to rest on the first.
// ABOUTME: The reader is always in charge: a picture they choose stays, and nothing moves on while they are busy.
import { pictures, type SkylinePicture } from '../layout/skyline.ts';

/** Milliseconds from one picture to the next. The first has no move to wait for. */
export const FIRST_HOLD = 5000;
export const HOLD = 6500;

export class OpeningShow {
  picture = $state<SkylinePicture>(pictures[0]);
  isPlaying = $state(false);
  /** Whether the bars travel to their places. Otherwise they are there at once. */
  isGliding = $state(false);
  /** Whether the show may go on: somebody can see it, and nobody is reading a bar or choosing a passport. */
  isFree = $state(true);
  /** Whether the show has been round and is back at the first picture. */
  #isBack = false;

  start() {
    this.isPlaying = true;
  }

  /** Waits for the next picture. For an effect: it runs again after every change and clears the timer before. */
  run(): (() => void) | undefined {
    if (!this.isPlaying || !this.isFree) return undefined;
    const timer = setTimeout(() => {
      if (this.#isBack) this.isPlaying = false;
      else this.#showNext();
    }, this.picture === pictures[0] ? FIRST_HOLD : HOLD);
    return () => clearTimeout(timer);
  }

  /** Stops here. A move that is under way ends at once. */
  pause() {
    this.isPlaying = false;
    this.settle();
  }

  /** Playing shows the next picture without waiting, so the button always does something. */
  toggle() {
    if (this.isPlaying) return this.pause();
    this.isPlaying = true;
    this.#showNext();
  }

  choose(picture: SkylinePicture) {
    this.isPlaying = false;
    this.#show(picture);
  }

  /** Ends a move that is under way: every bar is in its place at once. */
  settle() {
    this.isGliding = false;
  }

  #showNext() {
    this.#show(pictures[(pictures.indexOf(this.picture) + 1) % pictures.length]);
  }

  #show(picture: SkylinePicture) {
    this.picture = picture;
    this.isGliding = true;
    this.#isBack = picture === pictures[0];
  }
}
