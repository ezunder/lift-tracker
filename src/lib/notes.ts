// Workout notes: what happened with one exercise on one day, like "left shoulder pain".
// A note can also be a reminder, shown the next time the exercise is done until it's dismissed.
import { db } from './db.ts';
import type { WorkoutNote } from './types.ts';

export const NOTE_MAX = 500;

export async function findNote(workoutId: number, exerciseId: number): Promise<WorkoutNote | undefined> {
  return (await db.notes.where('workoutId').equals(workoutId).toArray()).find((n) => n.exerciseId === exerciseId);
}

/** Writes, changes or (with empty text) deletes the one note an exercise has in a workout. */
export async function putNote(workoutId: number, exerciseId: number, note: { text: string; remind: boolean; at: number }): Promise<void> {
  const old = await findNote(workoutId, exerciseId);
  const text = note.text.trim();
  if (!text) {
    if (old) await db.notes.delete(old.id!);
  } else if (old) {
    await db.notes.update(old.id!, { text, remind: note.remind });
  } else {
    await db.notes.add({ workoutId, exerciseId, text, remind: note.remind, at: note.at });
  }
}

/** Shows or stops showing a note the next time the exercise is done. The note itself stays. */
export async function setRemind(id: number, remind: boolean): Promise<void> {
  await db.notes.update(id, { remind });
}

/** Deletes a workout with no sets or notes left in it. Returns whether it did. */
export async function dropIfEmpty(workoutId: number): Promise<boolean> {
  const left = (await db.sets.where('workoutId').equals(workoutId).count()) + (await db.notes.where('workoutId').equals(workoutId).count());
  if (left > 0) return false;
  await db.workouts.delete(workoutId);
  return true;
}
