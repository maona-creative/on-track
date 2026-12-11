import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, X } from 'lucide-react';
import { getPlans, getSessions, getSets, getLastPerformance, createSession, logSet } from '../services/api';

function SetLogger({ onDone, disabled }) {
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  const fields = [
    { label: 'kg', value: weight, set: setWeight, inputMode: 'decimal' },
    { label: 'reps', value: reps, set: setReps, inputMode: 'numeric' },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {fields.map(field => (
          <label key={field.label} className="block rounded-2xl border-2 border-border bg-surface px-3 pt-1 focus-within:border-accent-gold">
            <span className="block text-center text-sm font-semibold uppercase tracking-widest text-text-muted">
              {field.label}
            </span>
            <input type="number" inputMode={field.inputMode} placeholder="–" value={field.value}
              onChange={(e) => field.set(e.target.value)}
              className="w-full bg-transparent text-center font-display text-4xl font-bold tabular-nums outline-none placeholder:text-border [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
          </label>
        ))}
      </div>
      <button type="button" disabled={disabled || !reps} onClick={async () => {
        const saved = await onDone(Number(weight), Number(reps));
        // Clear the inputs only if saving worked, so nothing typed is lost.
        if (saved) {
          setWeight('');
          setReps('');
        }
      }}
        className="mt-2 h-14 w-full rounded-2xl bg-accent-gold font-display text-2xl font-black uppercase tracking-wider text-background transition active:scale-[0.97] disabled:bg-surface-2 disabled:text-text-muted"
      >
        Done set
      </button>
    </div>
  );
}

// Local date as YYYY-MM-DD (toISOString would give the UTC date).
function today() {
  return new Date().toLocaleDateString('en-CA');
}

// Reads the plans and, if a workout was already started today, its saved sets.
async function loadToday() {
  const date = today();
  const [plans, sessions] = await Promise.all([getPlans(), getSessions(date, date)]);
  // If there are several sessions today, continue the newest one.
  const session = sessions.sort((a, b) => b.id - a.id)[0];
  const plan = session && plans.find(p => p.id === session.plan_id);
  if (!plan) return { plans };
  const sets = await getSets(session.id);
  return { plans, plan, session, sets };
}

// What was done on this exercise the last time before today.
function LastTime({ exerciseName }) {
  const [last, setLast] = useState(undefined); // undefined = loading, null = never done

  useEffect(() => {
    getLastPerformance(exerciseName, today())
      .then(setLast)
      .catch(() => {}); // only a hint: logging sets works without it
  }, [exerciseName]);

  if (last === undefined) return null;
  if (last === null) return <p className="mt-1 text-text-muted">First time: no earlier sets.</p>;

  const date = new Date(`${last.date}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  return (
    <p className="mt-1 text-text-muted">
      Last ({date}):{' '}
      <span className="font-semibold tabular-nums text-accent-gold">
        {last.sets.map(set => `${set.weight ?? 0} kg × ${set.reps}`).join(' · ')}
      </span>
    </p>
  );
}

function Today() {

   const [plans, setPlans] = useState([]);
   const [currentPlan, setCurrentPlan] = useState(null);
   const [exerciseIndex, setExerciseIndex] = useState(0); // which exercise is on screen
   const [showList, setShowList] = useState(false); // the "jump to exercise" list
   const [completedSets, setCompletedSets] = useState([]);
   const [sessionId, setSessionId] = useState(null); // null until the first set is logged
   const [saving, setSaving] = useState(false); // blocks double taps while a set is being saved
   const [error, setError] = useState('');
   const [loading, setLoading] = useState(true);
   
   useEffect(() => {
     loadToday()
       .then(({ plans, plan, session, sets }) => {
         setPlans(plans);
         if (!plan) return;
         setCurrentPlan(plan);
         setSessionId(session.id);
         setCompletedSets(sets);
         // Open the exercise of the last logged set.
         const lastName = sets.at(-1)?.exercise_name;
         const lastIndex = plan.exercises.findIndex(e => e.exercise_name === lastName);
         setExerciseIndex(Math.max(lastIndex, 0));
       })
       .catch(() => setError('Could not load your data. Is the server running?'))
       .finally(() => setLoading(false));
   }, []);

   async function saveSet(exercise, weight, reps) {
     setSaving(true);
     setError('');
     try {
       let id = sessionId;
       if (!id) {
         const now = new Date();
         const session = await createSession({
           date: today(),
           plan_id: currentPlan.id,
           started_at: now.toISOString(),
         });
         id = session.id;
         setSessionId(id);
       }
       await logSet(id, {
         exercise_name: exercise.exercise_name,
         muscle_group: exercise.muscle_group,
         weight,
         reps,
       });
       setCompletedSets(sets => [...sets, { exercise_name: exercise.exercise_name, weight, reps }]);
       return true;
     } catch {
       setError('Could not save the set. Is the server running?');
       return false;
     } finally {
       setSaving(false);
     }
   }

   // Show nothing until we know whether there is a workout to continue.
   if (loading) return null;

   if (!currentPlan) {
     return (
       <main className="mx-auto max-w-md px-5 pt-14 pb-28">
         <h1 className="font-display text-6xl font-black uppercase leading-[0.9]">
           Ready to <span className="text-accent-gold">train?</span>
         </h1>
         <p className="mt-3 text-lg text-text-muted">Pick a plan and get on track.</p>
         {error && <p role="alert" className="mt-3 text-accent-orange">{error}</p>}
         <div className="mt-10 space-y-3">
           {plans.map(plan => (
             <button
               key={plan.id}
               type="button"
               onClick={() => {
                 setCurrentPlan(plan);
                 setExerciseIndex(0);
               }}
               className="rise flex w-full items-center justify-between rounded-2xl border-l-8 border-accent-gold bg-surface px-5 py-5 text-left transition active:scale-[0.98]"
             >
               <span>
                 <span className="block font-display text-3xl font-bold uppercase">{plan.name}</span>
                 <span className="block text-text-muted">{plan.label} · {plan.exercises.length} exercises</span>
               </span>
               <ChevronRight className="text-accent-gold" size={32} />
             </button>
           ))}
         </div>
       </main>
     );
   }

   const exercises = currentPlan.exercises;
   const exercise = exercises[exerciseIndex];
   const exerciseSets = completedSets.filter(set => set.exercise_name === exercise.exercise_name);
   const arrowStyle = 'flex h-12 w-24 items-center justify-center rounded-2xl border-2 border-border bg-surface transition active:scale-95 disabled:opacity-30';

   return (
     <main className="mx-auto flex h-dvh max-w-md flex-col px-5 pt-3 pb-20">
       <p className="text-sm font-semibold uppercase tracking-widest text-text-muted">
         {currentPlan.name} · {currentPlan.label}
       </p>

       {/* One bar per exercise: gold = on screen, green = has sets */}
       <div className="mt-2 flex gap-1.5" aria-hidden="true">
         {exercises.map((e, i) => {
           const hasSets = completedSets.some(set => set.exercise_name === e.exercise_name);
           const color = i === exerciseIndex ? 'bg-accent-gold' : hasSets ? 'bg-success' : 'bg-surface-2';
           return <div key={e.id} className={`h-1.5 flex-1 rounded-full ${color}`} />;
         })}
       </div>

       <div key={exercise.id} className="rise flex min-h-0 flex-1 flex-col">
         <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-accent-orange">
           {exercise.muscle_group}
         </p>
         <h2 className="font-display text-3xl font-black uppercase leading-tight">
           <button type="button" onClick={() => setShowList(true)} className="flex items-center gap-2 text-left uppercase">
             {exercise.exercise_name}
             <ChevronDown className="shrink-0 text-accent-gold" size={28} />
           </button>
         </h2>
         <LastTime key={exercise.exercise_name} exerciseName={exercise.exercise_name} />

         <ol className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">
           {exerciseSets.length === 0 && <li className="text-text-muted">No sets yet.</li>}
           {exerciseSets.map((set, i) => (
             <li key={i} className="flex items-baseline justify-between border-b border-border pb-1">
               <span className="text-text-muted">Set {i + 1}</span>
               <span className="font-display text-2xl font-bold tabular-nums">
                 {set.weight} kg × {set.reps}
               </span>
             </li>
           ))}
         </ol>
       </div>

       <div className="pt-2">
         {error && <p role="alert" className="mb-3 text-accent-orange">{error}</p>}
         {/* key: each exercise gets its own inputs, so typed numbers don't carry over */}
         <SetLogger
           key={exercise.id}
           disabled={saving}
           onDone={(weight, reps) => saveSet(exercise, weight, reps)}
         />
         <div className="mt-2 flex items-center justify-between">
           <button type="button" aria-label="Previous exercise" className={arrowStyle}
             disabled={exerciseIndex === 0}
             onClick={() => setExerciseIndex(exerciseIndex - 1)}>
             <ChevronLeft size={32} />
           </button>
           <span className="font-display text-2xl font-bold tabular-nums text-text-muted">
             {exerciseIndex + 1} / {exercises.length}
           </span>
           <button type="button" aria-label="Next exercise" className={arrowStyle}
             disabled={exerciseIndex === exercises.length - 1}
             onClick={() => setExerciseIndex(exerciseIndex + 1)}>
             <ChevronRight size={32} />
           </button>
         </div>
       </div>

       {showList && (
         <div className="fixed inset-0 z-10 overflow-y-auto bg-background">
           <div className="mx-auto max-w-md px-5 py-3">
             <div className="flex items-center justify-between">
               <h2 className="font-display text-2xl font-black uppercase">Exercises</h2>
               <button type="button" aria-label="Close list" onClick={() => setShowList(false)} className="p-2">
                 <X size={28} />
               </button>
             </div>
             <ul className="mt-2 space-y-2">
               {exercises.map((e, i) => {
                 const count = completedSets.filter(set => set.exercise_name === e.exercise_name).length;
                 return (
                   <li key={e.id}>
                     <button
                       type="button"
                       onClick={() => {
                         setExerciseIndex(i);
                         setShowList(false);
                       }}
                       className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border-2 bg-surface px-4 py-2 text-left ${i === exerciseIndex ? 'border-accent-gold' : 'border-transparent'}`}
                     >
                       <span className="font-semibold">{e.exercise_name}</span>
                       <span className={`shrink-0 text-sm ${count ? 'text-success' : 'text-text-muted'}`}>
                         {count} {count === 1 ? 'set' : 'sets'}
                       </span>
                     </button>
                   </li>
                 );
               })}
             </ul>
           </div>
         </div>
       )}
     </main>
   );
}

export default Today

