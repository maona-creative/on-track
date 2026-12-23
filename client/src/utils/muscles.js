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
const ALIASES = { back: 'Back', quads: 'Legs', core: 'Core' };

export function groupOf(muscle) {
  if (ALIASES[muscle]) return ALIASES[muscle];
  return MUSCLE_GROUPS.find((g) => g.muscles.includes(muscle))?.name ?? 'Other';
}

// Groups any list head to toe: [['Shoulders', [item, ...]], ['Arms', [...]], ...]
// getMuscle(item) says which muscle an item trains. Empty groups are left out.
export function groupHeadToToe(items, getMuscle) {
  const byGroup = Map.groupBy(items, (item) => groupOf(getMuscle(item)));
  const order = [...MUSCLE_GROUPS.map((g) => g.name), 'Other'];
  return order.filter((name) => byGroup.has(name)).map((name) => [name, byGroup.get(name)]);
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
