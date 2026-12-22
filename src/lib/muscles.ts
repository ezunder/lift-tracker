import type { Exercise } from './types.ts';

/** The muscles the body diagram can color. */
export const MUSCLES = [
  { id: 'chest', label: 'Chest' },
  { id: 'front-delts', label: 'Front shoulders' },
  { id: 'rear-delts', label: 'Rear shoulders' },
  { id: 'biceps', label: 'Biceps' },
  { id: 'triceps', label: 'Triceps' },
  { id: 'forearms', label: 'Forearms' },
  { id: 'abs', label: 'Abs' },
  { id: 'obliques', label: 'Obliques' },
  { id: 'neck', label: 'Neck' },
  { id: 'traps', label: 'Traps' },
  { id: 'upper-back', label: 'Upper back & lats' },
  { id: 'lower-back', label: 'Lower back' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'abductors', label: 'Outer hips' },
  { id: 'adductors', label: 'Inner thighs' },
  { id: 'quads', label: 'Quads' },
  { id: 'hamstrings', label: 'Hamstrings' },
  { id: 'calves', label: 'Calves' },
] as const;

export type MuscleId = (typeof MUSCLES)[number]['id'];

const LABEL = new Map<string, string>(MUSCLES.map((m) => [m.id, m.label]));
export const muscleLabel = (id: string) => LABEL.get(id) ?? id;

/** Primary and secondary muscles for the exercises in the original spreadsheet, by name. */
const KNOWN: Record<string, [MuscleId[], MuscleId[]]> = {
  'back extensions': [['lower-back'], ['glutes', 'hamstrings']],
  'bent over row': [['upper-back'], ['rear-delts', 'biceps', 'lower-back']],
  'kneeling back row': [['upper-back'], ['rear-delts', 'biceps']],
  'lat pull down': [['upper-back'], ['biceps', 'rear-delts']],
  'lat pull down 2': [['upper-back'], ['biceps', 'rear-delts']],
  'lat pullover': [['upper-back'], ['chest', 'triceps']],
  'one arm row': [['upper-back'], ['rear-delts', 'biceps']],
  'renegade row': [['upper-back'], ['abs', 'obliques', 'biceps', 'rear-delts']],
  'reverse grip pull down': [['upper-back'], ['biceps']],
  shrug: [['traps'], ['forearms']],
  superman: [['lower-back'], ['glutes', 'hamstrings']],
  'hammer curl': [['biceps'], ['forearms']],
  'pinwheel curl': [['biceps'], ['forearms']],
  'standing curl': [['biceps'], ['forearms']],
  'seated calf raise': [['calves'], []],
  'stair steps': [['calves'], ['quads', 'glutes']],
  'standing one-leg calf raise': [['calves'], []],
  'bench fly': [['chest'], ['front-delts']],
  'bench press': [['chest'], ['front-delts', 'triceps']],
  'incline press': [['chest'], ['front-delts', 'triceps']],
  'kneeling one arm fly': [['chest'], ['front-delts']],
  'reverse wrist curls': [['forearms'], []],
  'wrist curls': [['forearms'], []],
  'good mornings': [['hamstrings'], ['lower-back', 'glutes']],
  'stiff leg deadlift': [['hamstrings'], ['glutes', 'lower-back']],
  'bulgarian squats': [['quads'], ['glutes', 'hamstrings']],
  lunge: [['quads'], ['glutes', 'hamstrings', 'calves']],
  squat: [['quads'], ['glutes', 'hamstrings', 'lower-back']],
  'arm circles': [['front-delts', 'rear-delts'], ['traps']],
  'band pull aparts': [['rear-delts'], ['upper-back', 'traps']],
  'bent over reverse fly': [['rear-delts'], ['upper-back', 'traps']],
  'cuban press': [['rear-delts'], ['front-delts', 'traps']],
  'lateral hold': [['front-delts', 'rear-delts'], ['traps']],
  'lateral raise': [['front-delts', 'rear-delts'], ['traps']],
  'standing shoulder press': [['front-delts'], ['triceps', 'traps']],
  'ab roller': [['abs'], ['obliques', 'upper-back']],
  'bird dog': [['abs', 'lower-back'], ['glutes']],
  'high-low chops': [['obliques'], ['abs', 'front-delts']],
  'low-high chops': [['obliques'], ['abs', 'front-delts', 'glutes']],
  plank: [['abs'], ['obliques', 'front-delts']],
  'kneeling extension': [['triceps'], []],
  'overhead extension': [['triceps'], []],
  'seated extension': [['triceps'], []],
  'tricep kickback': [['triceps'], []],
};

/** A first guess from the muscle group, for exercises not in the list above. */
const BY_GROUP: Record<string, MuscleId[]> = {
  back: ['upper-back'],
  'upper back': ['upper-back'],
  lats: ['upper-back'],
  'lower back': ['lower-back'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  arms: ['biceps', 'triceps'],
  forearms: ['forearms'],
  chest: ['chest'],
  shoulders: ['front-delts', 'rear-delts'],
  traps: ['traps'],
  neck: ['neck'],
  stomach: ['abs'],
  abs: ['abs'],
  core: ['abs', 'obliques'],
  obliques: ['obliques'],
  glutes: ['glutes'],
  quads: ['quads'],
  legs: ['quads', 'hamstrings'],
  hamstrings: ['hamstrings'],
  calves: ['calves'],
};

/** Starting muscles for an exercise: known by name, else guessed from its muscle group. */
export function suggestMuscles(name: string, group: string): { primaryMuscles: MuscleId[]; secondaryMuscles: MuscleId[] } {
  const known = KNOWN[name.trim().toLowerCase()];
  if (known) return { primaryMuscles: [...known[0]], secondaryMuscles: [...known[1]] };
  return { primaryMuscles: [...(BY_GROUP[group.trim().toLowerCase()] ?? [])], secondaryMuscles: [] };
}

/** Other words people may type in a spreadsheet for each muscle. */
const ALIASES: Record<string, MuscleId> = {
  pecs: 'chest',
  pectorals: 'chest',
  shoulders: 'front-delts',
  delts: 'front-delts',
  'front delts': 'front-delts',
  'side delts': 'front-delts',
  'rear delts': 'rear-delts',
  'upper back': 'upper-back',
  lats: 'upper-back',
  back: 'upper-back',
  'lower back': 'lower-back',
  stomach: 'abs',
  core: 'abs',
  trapezius: 'traps',
  glute: 'glutes',
  quadriceps: 'quads',
  hamstring: 'hamstrings',
  calf: 'calves',
  forearm: 'forearms',
  abductors: 'abductors',
  adductors: 'adductors',
};

const LOOKUP = new Map<string, MuscleId>([
  ...MUSCLES.flatMap((m) => [
    [m.id, m.id] as [string, MuscleId],
    [m.label.toLowerCase(), m.id] as [string, MuscleId],
  ]),
  ...Object.entries(ALIASES),
]);

/** Reads a spreadsheet cell like "Chest, Front shoulders". Returns the muscles and any words it didn't know. */
export function parseMuscles(text: string): { muscles: MuscleId[]; unknown: string[] } {
  const muscles: MuscleId[] = [];
  const unknown: string[] = [];
  for (const word of text.split(/[,;\n]/)) {
    const w = word.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!w) continue;
    const id = LOOKUP.get(w) ?? LOOKUP.get(w.replace(/-/g, ' '));
    if (!id) unknown.push(word.trim());
    else if (!muscles.includes(id)) muscles.push(id);
  }
  return { muscles, unknown };
}

export const musclesText = (ids: readonly string[] | undefined) => (ids ?? []).map(muscleLabel).join(', ');

export const hasMuscles = (e: Pick<Exercise, 'primaryMuscles' | 'secondaryMuscles'>) =>
  (e.primaryMuscles?.length ?? 0) + (e.secondaryMuscles?.length ?? 0) > 0;
