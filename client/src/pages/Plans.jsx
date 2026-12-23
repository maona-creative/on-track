import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, Trash2, X } from 'lucide-react';
import { getPlans, removeExerciseFromPlan } from '../services/api';
import { groupHeadToToe } from '../utils/muscles';
import ExercisePicker from '../components/ExercisePicker';

function Plans() {
  const [plans, setPlans] = useState([]);
  const [pickerPlanId, setPickerPlanId] = useState(null); // plan whose sheet is open
  const [confirmId, setConfirmId] = useState(null); // plan_exercises id waiting for the second tap
  const [error, setError] = useState('');

  function load() {
    getPlans().then(setPlans);
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(planId, planExerciseId) {
    try {
      await removeExerciseFromPlan(planId, planExerciseId);
      setConfirmId(null);
      setError('');
      load(); // the list is a copy of the DB: refetch, or the row stays on the screen
    } catch {
      setError('Could not remove the exercise');
    }
  }

  // Read from `plans` on every render, so the sheet sees the new exercise after load().
  const pickerPlan = plans.find((p) => p.id === pickerPlanId);

  return (
    <div className="mx-auto max-w-md space-y-8 p-4 pb-24">
      <h1 className="font-display text-3xl font-black uppercase tracking-wider">Plans</h1>
      {error && <p className="text-sm text-accent-orange">{error}</p>}

      {plans.map((plan) => (
        <section key={plan.id} className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-black uppercase tracking-wider">
              {plan.name} <span className="text-text-muted">· {plan.label}</span>
            </h2>
            <button type="button" onClick={() => setPickerPlanId(plan.id)}
              className="flex h-10 items-center gap-1 rounded-2xl bg-accent-gold px-3 font-display text-lg font-black uppercase tracking-wider text-background transition active:scale-[0.97]">
              <Plus size={18} strokeWidth={3} /> Exercise
            </button>
          </div>

          {groupHeadToToe(plan.exercises, (e) => e.muscle_group).map(([group, items]) => (
            <div key={group}>
              <h3 className="text-sm font-semibold uppercase tracking-widest text-accent-orange">{group}</h3>
              <ul className="mt-1 divide-y divide-border rounded-xl border-2 border-border bg-surface">
                {items.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span>{e.exercise_name}</span>
                    {confirmId === e.id ? (
                      <span className="flex items-center gap-2">
                        <button type="button" onClick={() => remove(plan.id, e.id)}
                          className="rounded-lg bg-accent-orange px-3 py-1 text-sm font-semibold text-background">
                          Remove?
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)} aria-label="Cancel" className="p-1 text-text-muted">
                          <X size={18} />
                        </button>
                      </span>
                    ) : (
                      <span className="flex items-center gap-3">
                        <span className="text-sm text-text-muted">{e.rest_seconds}s rest</span>
                        <button type="button" onClick={() => setConfirmId(e.id)} aria-label={`Remove ${e.exercise_name}`}
                          className="p-1 text-text-muted">
                          <Trash2 size={18} />
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}

      <Dialog.Root open={pickerPlan !== undefined} onOpenChange={(open) => { if (!open) setPickerPlanId(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
          <Dialog.Content aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90svh] max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-border bg-background p-4 pb-8">
            <div className="mb-3 flex items-center justify-between">
              <Dialog.Title className="font-display text-2xl font-black uppercase tracking-wider">
                Add to {pickerPlan?.name}
              </Dialog.Title>
              <Dialog.Close className="p-2 text-text-muted" aria-label="Close"><X size={22} /></Dialog.Close>
            </div>
            {pickerPlan && <ExercisePicker plan={pickerPlan} onAdded={load} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

export default Plans;
