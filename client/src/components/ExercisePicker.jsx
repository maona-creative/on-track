import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import ExerciseInfo from './ExerciseInfo';
import { searchExercises, addExerciseToPlan } from '../services/api';
import { MUSCLE_GROUPS, EQUIPMENT, muscleLabel } from '../utils/muscles';

function Chip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`h-9 rounded-xl border-2 px-3 text-sm font-semibold transition ${active ? 'border-accent-gold bg-accent-gold text-background' : 'border-border bg-surface text-text-muted'}`}>
      {children}
    </button>
  );
}

// Muscle first (head to toe), optional equipment, optional name search.
// Tap an exercise: it is added at the end of the plan with a default rest time.
function ExercisePicker({ plan, onAdded }) {
  const [muscle, setMuscle] = useState(null);
  const [equipment, setEquipment] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');

  const inPlan = new Set(plan.exercises.map((e) => e.exercise_name));

  // Search again whenever a filter changes. Typing waits 300 ms, so we do not
  // call the server on every letter. The cleanup throws away an old answer
  // that arrives after a newer search was started.
  useEffect(() => {
    if (!muscle && !query.trim()) return;
    let ignore = false;
    const timer = setTimeout(() => {
      searchExercises({ muscle, equipment, q: query.trim() })
        .then((rows) => { if (!ignore) { setResults(rows); setError(''); } })
        .catch(() => { if (!ignore) setError('Could not load exercises'); });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [muscle, equipment, query]);

  const visible = muscle || query.trim() ? results : [];

  async function add(exercise) {
    try {
      await addExerciseToPlan(plan.id, {
        exercise_name: exercise.name,
        // muscles are sorted by factor, so [0] is the primary muscle
        muscle_group: exercise.muscles[0].muscle,
        rest_seconds: exercise.mechanic === 'compound' ? 150 : 90,
      });
      setError('');
      onAdded(); // reload the plan, so the row below turns into "In plan"
    } catch {
      setError('Could not add the exercise');
    }
  }

  return (
    <div className="space-y-4">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name"
        className="h-11 w-full rounded-xl border-2 border-border bg-surface px-3 text-base" />

      <div className="space-y-2">
        {MUSCLE_GROUPS.map((group) => (
          <div key={group.name} className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-xs font-semibold uppercase tracking-widest text-accent-orange">{group.name}</span>
            {group.muscles.map((m) => (
              <Chip key={m} active={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
                {muscleLabel(m)}
              </Chip>
            ))}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {EQUIPMENT.map((eq) => (
          <Chip key={eq.value} active={equipment === eq.value}
            onClick={() => setEquipment(equipment === eq.value ? null : eq.value)}>
            {eq.label}
          </Chip>
        ))}
      </div>

      {error && <p className="text-sm text-accent-orange">{error}</p>}

      {!muscle && !query.trim() && (
        <p className="text-sm text-text-muted">Pick a muscle or type a name.</p>
      )}
      {(muscle || query.trim()) && visible.length === 0 && !error && (
        <p className="text-sm text-text-muted">No exercises found.</p>
      )}

      <ul className="space-y-2">
        {visible.map((ex) => {
          const added = inPlan.has(ex.name);
          return (
            <li key={ex.id} className="flex items-center gap-1 rounded-xl border-2 border-border bg-surface">
              <button type="button" disabled={added} onClick={() => add(ex)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 p-3 text-left disabled:opacity-50">
                <span>
                  <span className="block font-semibold">{ex.name}</span>
                  <span className="block text-xs text-text-muted">
                    {ex.equipment} · {ex.muscles.map((m) => `${m.muscle}${m.factor < 1 ? ` ×${m.factor}` : ''}`).join(', ')}
                  </span>
                </span>
                {added ? <Check size={20} className="shrink-0 text-accent-gold" /> : <Plus size={20} className="shrink-0 text-accent-gold" />}
              </button>
              {/* outside the add button: a button inside a button is not valid HTML */}
              <ExerciseInfo name={ex.name} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default ExercisePicker;
