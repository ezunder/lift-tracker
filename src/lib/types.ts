import type { InSet } from './photoSets.ts';

export type Measure = 'reps' | 'seconds';

export interface Exercise {
  id?: number;
  name: string;
  muscleGroup: string;
  measure: Measure;
  defaultReps: number[];
  instructions: string;
  tips: string;
  /** Web articles and more videos, one per line: a title, then its link. */
  url: string;
  /** The main video. */
  youtubeUrl: string;
  /** An always-shown note from before workout notes. No longer offered once it's empty. */
  notes: string;
  /** Journal articles, one per line: a title, then its link. Missing in older data. */
  furtherReading?: string;
  hidden: boolean;
  /**
   * Whether sets record a weight. Off for exercises like planks or push-ups. Missing means not
   * decided yet: the app sets it from the exercise's history when it opens (see fillUsesWeight).
   */
  usesWeight?: boolean;
  /**
   * Muscles colored on the body diagram, as ids from muscles.ts. Missing means not set yet: the app
   * fills them in when it opens (see fillMuscles).
   */
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
}

export interface Routine {
  id?: number;
  name: string;
  position: number;
  /** Exercise IDs in the order they're done. */
  exerciseIds: number[];
  /** "Last Completed" date carried over from the old spreadsheet. */
  importedLastDone: number | null;
  /** Shown on the start screen. Missing means yes, so older data shows every routine. */
  onHome?: boolean;
}

export interface Workout {
  id?: number;
  /** null for single-exercise workouts and for history imported from the old spreadsheet. */
  routineId: number | null;
  startedAt: number;
  endedAt: number | null;
  finished: boolean;
}

export interface SetRow {
  id?: number;
  workoutId: number;
  exerciseId: number;
  setNumber: number;
  /** In pounds, whichever unit is shown. */
  weight: number;
  reps: number;
  at: number;
}

/** A note about one exercise in one workout. An exercise has at most one per workout. */
export interface WorkoutNote {
  id?: number;
  workoutId: number;
  exerciseId: number;
  text: string;
  /** Shown the next time the exercise is done, until dismissed. */
  remind: boolean;
  at: number;
}

export interface Photo extends InSet {
  id?: number;
  exerciseId: number;
  position: number;
  blob: Blob;
}

/** Shown at random on the "Workout complete" screen. */
export interface VictoryPicture {
  id?: number;
  addedAt: number;
  blob: Blob;
}

export interface KV {
  key: string;
  value: unknown;
}

export interface SetValues {
  /** In pounds, whichever unit is shown. */
  weight: number;
  reps: number;
}
