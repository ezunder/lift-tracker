import Dexie, { type EntityTable } from 'dexie';
import type { Exercise, KV, Photo, Routine, SetRow, VictoryPicture, Workout, WorkoutNote } from './types.ts';

export class LiftDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  routines!: EntityTable<Routine, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  sets!: EntityTable<SetRow, 'id'>;
  photos!: EntityTable<Photo, 'id'>;
  victory!: EntityTable<VictoryPicture, 'id'>;
  notes!: EntityTable<WorkoutNote, 'id'>;
  kv!: EntityTable<KV, 'key'>;

  constructor() {
    super('lift-tracker');
    this.version(1).stores({
      exercises: '++id, &name, muscleGroup',
      routines: '++id, position',
      workouts: '++id, startedAt, routineId',
      sets: '++id, workoutId, exerciseId',
      photos: '++id, exerciseId',
      kv: '&key',
    });
    this.version(2).stores({ victory: '++id' });
    this.version(3).stores({ notes: '++id, workoutId, exerciseId' });
  }
}

export const db = new LiftDB();

export async function getKV<T>(key: string): Promise<T | undefined> {
  const row = await db.kv.get(key);
  return row?.value as T | undefined;
}

export async function setKV(key: string, value: unknown): Promise<void> {
  await db.kv.put({ key, value });
}

export async function delKV(key: string): Promise<void> {
  await db.kv.delete(key);
}
