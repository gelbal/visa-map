// ABOUTME: Holds the reader's place in the story, their passport and an optional detour.
// ABOUTME: The scene is computed from those three, never patched step by step.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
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

  constructor(steps: Step[], data: Dataset, place: Place) {
    this.steps = steps;
    this.data = data;
    this.goTo(place);
  }

  /** Comes back to a place in one go, as from a link or with the browser's Back button. */
  goTo({ step, reader, detour, cameFrom = null }: Place) {
    this.step = step ?? this.steps[0].id;
    this.reader = reader;
    this.detour = detour;
    this.cameFrom = cameFrom;
  }

  get scene(): Scene {
    return settle(this.detour ?? this.find(this.step).scene(this.passport, this.data), this.data);
  }

  /** The passport to follow. */
  get passport(): Iso3 {
    return this.reader ?? DEFAULT_PASSPORT;
  }

  /** Everything needed to come back to this exact view. The opening view needs no step. */
  get place(): Place {
    const step = this.step === this.steps[0].id ? null : this.step;
    return { step, reader: this.reader, detour: this.detour };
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
    const isAboutReader = this.detour.subject === this.detour.reader;
    const subject = isAboutReader ? this.passport : this.detour.subject;
    this.detour = { ...this.detour, reader: this.passport, subject };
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
