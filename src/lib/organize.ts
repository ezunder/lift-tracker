import type { Exercise } from './types.ts';

/** How an exercise list is ordered: by muscle group, A–Z, or most recently done first. */
export type ExerciseSort = 'group' | 'name' | 'recent';

export const SORTS: { id: ExerciseSort; label: string }[] = [
  { id: 'group', label: 'Muscle group' },
  { id: 'name', label: 'A–Z' },
  { id: 'recent', label: 'Recent' },
];

export interface Section {
  /** Muscle group heading; empty for the A–Z and Recent lists. */
  name: string;
  list: Exercise[];
}

/**
 * Filters exercises by a search (name or muscle group) and orders them.
 * `last` gives when each exercise was last done. Recent puts the newest day first, A–Z within a day,
 * and exercises never done last.
 */
export function organize(exercises: Exercise[], sort: ExerciseSort, search: string, last: Map<number, number>): Section[] {
  const q = search.trim().toLowerCase();
  const list = exercises.filter((ex) => !q || ex.name.toLowerCase().includes(q) || ex.muscleGroup.toLowerCase().includes(q));
  const byName = (a: Exercise, b: Exercise) => a.name.localeCompare(b.name);

  if (sort === 'name') return list.length ? [{ name: '', list: list.sort(byName) }] : [];
  if (sort === 'recent') {
    // Newest day first; exercises done on the same day are A–Z, not in the order they were done.
    const day = (ex: Exercise) => {
      const t = last.get(ex.id!);
      if (!t) return 0;
      const d = new Date(t);
      return d.getFullYear() * 10_000 + (d.getMonth() + 1) * 100 + d.getDate();
    };
    return list.length ? [{ name: '', list: list.sort((a, b) => day(b) - day(a) || byName(a, b)) }] : [];
  }
  const groups = new Map<string, Exercise[]>();
  for (const ex of list) {
    const g = ex.muscleGroup || 'Other';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(ex);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, l]) => ({ name, list: l.sort(byName) }));
}
