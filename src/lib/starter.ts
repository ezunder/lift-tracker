// "Start with basic exercises" on a new phone: six exercises with pictures, and a routine of them.
import { db } from './db.ts';
import { STARTER_EXERCISES, STARTER_ROUTINE } from './starterExercises.ts';
import type { Photo } from './types.ts';

const PICTURES = import.meta.glob<string>('../assets/starter/*.jpg', { eager: true, query: '?url', import: 'default' });

async function picture(file: string): Promise<Blob> {
  const res = await fetch(PICTURES[`../assets/starter/${file}`]).catch(() => null);
  if (!res?.ok) throw new Error("The exercise pictures couldn't be loaded. Check your internet connection and try again.");
  return new Blob([await res.arrayBuffer()], { type: 'image/jpeg' });
}

/** For an empty app only. These pictures come with the app, so they don't count as ones to back up. */
export async function addStarter(): Promise<void> {
  const blobs = await Promise.all(STARTER_EXERCISES.map((e) => picture(e.picture)));
  await db.transaction('rw', [db.exercises, db.routines, db.photos], async () => {
    // A second tap, or another open window, may have got here first.
    if (await db.exercises.count()) return;
    const ids = new Map<string, number>();
    for (const [i, { picture: _, ...ex }] of STARTER_EXERCISES.entries()) {
      const exerciseId = (await db.exercises.add({ ...ex, notes: '', hidden: false })) as number;
      ids.set(ex.name, exerciseId);
      await db.photos.add({ exerciseId, position: 0, blob: blobs[i] } as Photo);
    }
    await db.routines.add({ name: STARTER_ROUTINE.name, position: 0, exerciseIds: STARTER_ROUTINE.exercises.map((n) => ids.get(n)!), importedLastDone: null });
  });
}
