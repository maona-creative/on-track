// "Double progression": add reps inside the range, add weight at the top of the range.
// These numbers are defaults for every exercise; change them here.
export const REP_MIN = 6;
export const REP_MAX = 12;
export const WEIGHT_STEP = 1; // kg

// sets: the sets of ONE exercise from the last session ({ weight, reps }, left/right already merged).
// Returns { weight, reps, text } or null when there is nothing to base a hint on.
//
// The heaviest weight used is the one that counts, because lighter sets are usually
// a drop after fatigue or a weight that was too light:
//   5 kg x 9, 4 kg x 15, 4 kg x 15  ->  look at 5 kg only.
export function nextTarget(sets) {
  const done = sets
    .map(set => ({ weight: Number(set.weight) || 0, reps: Number(set.reps) }))
    .filter(set => set.reps > 0);
  if (done.length === 0) return null;

  const top = Math.max(...done.map(set => set.weight));
  const reps = done.filter(set => set.weight === top).map(set => set.reps);
  const weakest = Math.min(...reps);
  const best = Math.max(...reps);

  // Bodyweight exercise: only reps can grow.
  if (top === 0) {
    return { weight: 0, reps: weakest + 1, text: `Aim for ${weakest + 1}+ reps` };
  }
  // Every set at the top of the range: the weight is too light.
  if (weakest >= REP_MAX) {
    const weight = top + WEIGHT_STEP;
    return { weight, reps: REP_MIN, text: `Go up to ${weight} kg` };
  }
  // Even the best set is under the range: the weight is too heavy.
  if (best < REP_MIN) {
    const weight = Math.max(top - WEIGHT_STEP, 0);
    return { weight, reps: REP_MIN, text: `Too heavy: try ${weight} kg` };
  }
  // Inside the range: same weight, one more rep on the weakest set.
  const target = Math.min(weakest + 1, REP_MAX);
  return { weight: top, reps: target, text: `Stay at ${top} kg, aim for ${target}+ reps` };
}
