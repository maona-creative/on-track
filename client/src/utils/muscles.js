// Body from head to toe. One place for the order: the Plans page, the exercise
// picker and (later) the progress colours all read it.
// `muscles` are the names used by the exercise library (free-exercise-db).
export const MUSCLE_GROUPS = [
  { name: 'Shoulders', muscles: ['neck', 'traps', 'shoulders'] },
  { name: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
  { name: 'Chest', muscles: ['chest'] },
  { name: 'Back', muscles: ['lats', 'middle back', 'lower back'] },
  { name: 'Core', muscles: ['abdominals'] },
  { name: 'Glutes', muscles: ['glutes'] },
  { name: 'Legs', muscles: ['quadriceps', 'hamstrings', 'adductors', 'abductors', 'calves'] },
];

// Older plan rows use our own short names (seed: back, quads, core).
// Each one stands for one muscle of the library.
const MUSCLE_ALIASES = { back: 'lats', quads: 'quadriceps', core: 'abdominals' };

export function normalizeMuscle(muscle) {
  return MUSCLE_ALIASES[muscle] ?? muscle;
}

export function groupOf(muscle) {
  muscle = normalizeMuscle(muscle);
  return MUSCLE_GROUPS.find((g) => g.muscles.includes(muscle))?.name ?? 'Other';
}

// Groups any list head to toe: [['Shoulders', [item, ...]], ['Arms', [...]], ...]
// getMuscle(item) says which muscle an item trains. Empty groups are left out.
export function groupHeadToToe(items, getMuscle) {
  const byGroup = Map.groupBy(items, (item) => groupOf(getMuscle(item)));
  const order = [...MUSCLE_GROUPS.map((g) => g.name), 'Other'];
  return order.filter((name) => byGroup.has(name)).map((name) => [name, byGroup.get(name)]);
}

// Same, but one group per MUSCLE, still head to toe: [['biceps', [item, ...]], ['triceps', [...]], ...]
export function groupByMuscle(items, getMuscle) {
  const byMuscle = Map.groupBy(items, (item) => normalizeMuscle(getMuscle(item)));
  const order = MUSCLE_GROUPS.flatMap((g) => g.muscles);
  const rank = (m) => (order.includes(m) ? order.indexOf(m) : order.length);
  return [...byMuscle].sort(([a], [b]) => rank(a) - rank(b));
}

// Library names are lower case; show them with a capital letter.
export function muscleLabel(muscle) {
  return muscle.charAt(0).toUpperCase() + muscle.slice(1);
}

// "body only" is the dataset's name for bodyweight.
export const EQUIPMENT = [
  { value: 'body only', label: 'Bodyweight' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'kettlebells', label: 'Kettlebell' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'cable', label: 'Cable' },
  { value: 'machine', label: 'Machine' },
  { value: 'bands', label: 'Bands' },
  { value: 'other', label: 'Other' },
];

// Weekly sets per muscle. Information, not pressure: no red.
// below 4 = neutral, 4 to 7.5 = on the way (gold), 8 and more = enough (green).
export const SETS_ENOUGH = 8;
export const SETS_FULL_BAR = 10;
export function setsLevel(sets) {
  if (sets >= SETS_ENOUGH) return 'enough';
  if (sets >= 4) return 'onTheWay';
  return 'low';
}
