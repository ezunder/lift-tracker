// Exercise pictures can come in two sets, male and female. Settings > Appearance picks which one shows,
// along with the muscle diagrams. Pictures people add themselves belong to neither, and always show.
import type { BodyType } from './bodyShapes.ts';

export interface InSet {
  /** Missing means it shows with either choice. */
  set?: BodyType;
}

/** The pictures to show. An exercise with none for this choice shows what it has. */
export function photosFor<T extends InSet>(photos: T[], choice: BodyType): T[] {
  return photos.some((p) => p.set === choice) ? photos.filter((p) => !p.set || p.set === choice) : photos;
}

/** For copying a picture to or from a file: its set, if it has one. Anything else in the file is left out. */
export const setOf = (p: { set?: unknown }): InSet => (p.set === 'male' || p.set === 'female' ? { set: p.set } : {});
