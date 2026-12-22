// ABOUTME: Holds the reader's place in the story, their passport, the one they compare it with and an optional detour.
// ABOUTME: The scene is computed from those, never patched step by step.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { defaultOther } from './examples.ts';
import { DEFAULT_PASSPORT, type Scene, type SceneChange } from './scene.ts';
import type { Step } from './steps.ts';
import { settle } from './support.ts';

export interface Place {
  /** The story step on screen. */
  step: string | null;
  /** The passport the reader chose, or null while the story follows the default one. It stays with them. */
  reader: Iso3 | null;
  /** The scene the reader built with the controls. It lasts until they reach another step. */
  detour: Scene | null;
  /** The country the reader picked to compare with in the story, or null for the one the story picks. */
  compared: Iso3 | null;
  /** The step from which the reader jumped into the explorer. The browser's history keeps it, the link does not. */
  cameFrom?: string | null;
}

export class SceneStore {
  readonly steps: Step[];
  readonly data: Dataset;
  step = $state('');
  /** The reader has reached the notes below the last step. */
  isPastStory = $state(false);
  /** The step from which the reader jumped into the explorer. */
  cameFrom = $state<string | null>(null);
  reader = $state<Iso3 | null>(null);
  detour = $state.raw<Scene | null>(null);
  compared = $state<Iso3 | null>(null);

  constructor(steps: Step[], data: Dataset, place: Place) {
    this.steps = steps;
    this.data = data;
    this.goTo(place);
  }

  /** Comes back to a place in one go, as from a link or with the browser's Back button. */
  goTo({ step, reader, detour, compared, cameFrom = null }: Place) {
    this.step = step ?? this.steps[0].id;
    this.reader = reader;
    this.detour = detour;
    this.compared = compared;
    this.cameFrom = cameFrom;
  }

  get scene(): Scene {
    return settle(this.detour ?? this.find(this.step).scene(this.passport, this.data, this.other), this.data);
  }

  /** The passport to follow. */
  get passport(): Iso3 {
    return this.reader ?? DEFAULT_PASSPORT;
  }

  /** The passport the story compares with. A choice that equals the reader's own passport has to wait until they change it. */
  get other(): Iso3 {
    return this.compared && this.compared !== this.passport ? this.compared : defaultOther(this.passport, this.data);
  }

  /** Everything needed to come back to this exact view, as it is on screen. The opening view needs no step. */
  get place(): Place {
    const step = this.step === this.steps[0].id ? null : this.step;
    return { step, reader: this.reader, detour: this.detour && this.scene, compared: this.compared };
  }

  get isDetour(): boolean {
    return this.detour !== null;
  }

  /** Null when the reader has scrolled past the last step. The picture stays as it was, in case they come back. */
  goToStep(id: string | null) {
    this.isPastStory = id === null;
    if (id === null || id === this.step) return;
    this.step = this.find(id).id;
    this.detour = null;
  }

  choosePassport(iso3: Iso3 | null) {
    this.reader = iso3;
    if (!this.detour) return;
    const { reader, subject, other } = this.detour;
    const follow = (country: Iso3) => (country === reader ? this.passport : country);
    this.detour = { ...this.detour, reader: this.passport, subject: follow(subject), other: other && follow(other) };
  }

  compareWith(iso3: Iso3 | null) {
    this.compared = iso3;
  }

  /** A change may be spread from a complete scene, so the reader is set last: only `choosePassport` changes them. */
  explore(change: SceneChange) {
    this.detour = { ...this.scene, ...change, reader: this.passport };
  }

  /** Jumps to the explorer and keeps the picture that is on screen. */
  enterExplorer(id: string) {
    const scene = this.scene;
    this.cameFrom = this.step;
    this.step = this.find(id).id;
    this.detour = scene;
  }

  private find(id: string): Step {
    const step = this.steps.find((candidate) => candidate.id === id);
    if (!step) throw new Error(`There is no story step called "${id}"`);
    return step;
  }
}
