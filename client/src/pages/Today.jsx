import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, X } from 'lucide-react';
import beepUrl from '../assets/sounds/beep-countdown.mp3';
import { nextTarget } from '../utils/progression';
import { groupByMuscle } from '../utils/muscles';
import { thisWeek } from '../utils/week';
import MuscleBar from '../components/MuscleBar';
import ExerciseInfo from '../components/ExerciseInfo';
import { getPlans, getSessions, getSets, getWeeklyVolume, getLastPerformance, createSession, finishSession, logSet, updateSet, deleteSet } from '../services/api';

const SIDES = [
  { value: 'both', label: 'Both' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];
const SIDE_SHORT = { left: 'L', right: 'R' };

function SetLogger({ onDone, disabled }) {
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [side, setSide] = useState('both'); // stays selected after saving: left set, then right set

  const fields = [
    { label: 'kg', value: weight, set: setWeight, inputMode: 'decimal' },
    { label: 'reps', value: reps, set: setReps, inputMode: 'numeric' },
  ];

  return (
    <div>
      <div className="mb-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Side">
        {SIDES.map(option => (
          <button key={option.value} type="button" role="radio" aria-checked={side === option.value}
            onClick={() => setSide(option.value)}
            className={`h-10 rounded-xl border-2 font-display text-lg font-bold uppercase transition ${side === option.value ? 'border-accent-gold bg-accent-gold text-background' : 'border-border bg-surface text-text-muted'}`}>
            {option.label}
          </button>
        ))}
      </div>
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
        unlockBeep(); // must happen inside the tap, before any await
        const saved = await onDone(Number(weight), Number(reps), side);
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

// The sound lasts 3.5 s and is made for the last 3 seconds of the rest.
const beep = new Audio(beepUrl);
const BEEP_MS = 3500;

// Browsers (mostly phones) only allow sound that starts from a tap. We call this inside
// the "Done set" tap: play it silently once, so the browser lets us play it later.
function unlockBeep() {
  beep.muted = true;
  beep.play()
    .then(() => {
      beep.pause();
      beep.currentTime = 0;
      beep.muted = false;
    })
    .catch(() => { beep.muted = false; });
}

// Counts down to endsAt (a timestamp, so it stays right if the phone sleeps).
function RestTimer({ endsAt, onAdjust, onClose }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  // Start the sound so that it ends together with the rest. Runs again when +/-15 s changes endsAt.
  useEffect(() => {
    const delay = endsAt - Date.now() - BEEP_MS;
    if (delay < 0) return;
    const timer = setTimeout(() => {
      beep.currentTime = 0;
      beep.play().catch(() => {});
    }, delay);
    return () => {
      clearTimeout(timer);
      beep.pause();
    };
  }, [endsAt]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  // Keep the screen on while the rest timer is on screen, so the phone does not sleep and the sound can play.
  // The browser drops the lock when the page is hidden, so we ask for it again when the page comes back.
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock = null;
    let closed = false;
    const request = async () => {
      try {
        const l = await navigator.wakeLock.request('screen');
        if (closed) l.release();
        else lock = l;
      } catch { /* denied (e.g. low battery): the timer still works */ }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') request();
    };
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release();
    };
  }, []);

  // Rest is over: show "Go!" for a moment, then hide.
  useEffect(() => {
    if (left > 0) return;
    const timer = setTimeout(onClose, 2000);
    return () => clearTimeout(timer);
  }, [left, onClose]);

  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, '0');
  const small = 'h-11 rounded-xl border-2 border-border px-3 font-display text-lg font-bold tabular-nums active:scale-95';

  return (
    <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl border-2 border-accent-gold bg-surface px-3 py-2">
      {left > 0 ? (
        <>
          <button type="button" className={small} onClick={() => onAdjust(-15)}>−15</button>
          <span className="font-display text-4xl font-black tabular-nums text-accent-gold" role="timer">
            {minutes}:{seconds}
          </span>
          <button type="button" className={small} onClick={() => onAdjust(15)}>+15</button>
          <button type="button" className={`${small} text-text-muted`} onClick={onClose}>Skip</button>
        </>
      ) : (
        <span className="w-full text-center font-display text-4xl font-black uppercase text-success">Go!</span>
      )}
    </div>
  );
}

// One logged set. Tap it to fix the numbers or delete it.
function SetRow({ set, number, editing, disabled, onOpen, onClose, onSave, onDelete }) {
  const [weight, setWeight] = useState(String(set.weight ?? ''));
  const [reps, setReps] = useState(String(set.reps ?? ''));

  if (!editing) {
    return (
      <li>
        <button type="button" onClick={onOpen}
          className="flex w-full items-baseline justify-between border-b border-border pb-1 text-left">
          <span className="text-text-muted">Set {number}</span>
          <span className="font-display text-2xl font-bold tabular-nums">
            {SIDE_SHORT[set.side] && <span className="mr-2 text-accent-orange">{SIDE_SHORT[set.side]}</span>}
            {set.weight} kg × {set.reps}
          </span>
        </button>
      </li>
    );
  }

  const inputStyle = 'w-full rounded-xl border-2 border-border bg-surface px-3 py-2 text-center font-display text-2xl font-bold tabular-nums outline-none focus:border-accent-gold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

  return (
    <li className="rounded-2xl border-2 border-accent-gold bg-surface-2 p-3">
      <p className="mb-2 text-text-muted">Edit set {number}</p>
      <div className="grid grid-cols-2 gap-3">
        <input type="number" inputMode="decimal" aria-label="kg" value={weight}
          onChange={(e) => setWeight(e.target.value)} className={inputStyle} />
        <input type="number" inputMode="numeric" aria-label="reps" value={reps}
          onChange={(e) => setReps(e.target.value)} className={inputStyle} />
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={disabled || !reps} onClick={() => onSave(Number(weight), Number(reps))}
          className="h-11 flex-1 rounded-xl bg-accent-gold font-display text-lg font-black uppercase text-background disabled:bg-surface disabled:text-text-muted">
          Save
        </button>
        <button type="button" disabled={disabled} onClick={onClose}
          className="h-11 flex-1 rounded-xl border-2 border-border font-display text-lg font-bold uppercase">
          Cancel
        </button>
        <button type="button" disabled={disabled} onClick={onDelete}
          className="h-11 flex-1 rounded-xl border-2 border-accent-orange font-display text-lg font-bold uppercase text-accent-orange">
          Delete
        </button>
      </div>
    </li>
  );
}

// Local date as YYYY-MM-DD (toISOString would give the UTC date).
function today() {
  return new Date().toLocaleDateString('en-CA');
}

// Reads the plans and, if a workout was already started today, its saved sets.
// A workout with no new set for this long is treated as finished.
const STALE_AFTER_MS = 3 * 60 * 60 * 1000;

// 2520000 ms -> "42 min", 3900000 ms -> "1 h 05 min"
function formatDuration(ms) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

// "Started 18:05 · 42 min". Ticks every 30 s so the minutes stay current.
function WorkoutClock({ startedAt }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const start = new Date(startedAt);
  return (
    <span className="tabular-nums">
      Started {start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {formatDuration(now - start)}
    </span>
  );
}

async function loadToday() {
  const date = today();
  const [plans, sessions] = await Promise.all([getPlans(), getSessions(date, date)]);
  // Continue the newest session that is not finished (a finished workout does not reopen).
  const session = sessions.filter(s => !s.finished_at).sort((a, b) => b.id - a.id)[0];
  const plan = session && plans.find(p => p.id === session.plan_id);
  if (!plan) return { plans };
  const sets = await getSets(session.id);
  // Forgot to press Finish? After 3 hours without a set the workout is over: close it at the
  // time of its last set, so the duration stays true, and start a fresh workout.
  const lastActivity = sets.reduce((latest, s) => (s.logged_at > latest ? s.logged_at : latest), session.started_at ?? '');
  if (lastActivity && Date.now() - new Date(lastActivity) > STALE_AFTER_MS) {
    await finishSession(session.id, lastActivity).catch(() => {}); // not fatal: it is closed next time
    return { plans };
  }
  return { plans, plan, session, sets };
}

// Left and right sets of one exercise count as ONE set, and the weaker side is shown:
// left 10 + right 11 -> 10. The k-th left set is paired with the k-th right set.
// A side without a partner stays alone and keeps its L / R label.
function mergeSides(sets) {
  const seen = { left: 0, right: 0 };
  const byKey = { left: [], right: [] };
  sets.forEach(set => { if (set.side in byKey) byKey[set.side].push(set); });

  const result = [];
  for (const set of sets) {
    if (!(set.side in byKey)) {
      result.push(set);
      continue;
    }
    const other = set.side === 'left' ? 'right' : 'left';
    const k = seen[set.side]++;
    const partner = byKey[other][k];
    if (!partner) {
      result.push(set); // no partner: shown alone with its label
    } else if (set.side === 'left') {
      // the pair sits where the left set was; the right set is skipped below
      result.push({
        ...set,
        side: 'both',
        weight: Math.min(set.weight ?? 0, partner.weight ?? 0),
        reps: Math.min(Number(set.reps), Number(partner.reps)),
      });
    }
  }
  return result;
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

  const sets = mergeSides(last.sets);
  const next = nextTarget(sets);

  return (
    <div className="mt-1">
      <p className="text-text-muted">
        Last ({date}):{' '}
        <span className="font-semibold tabular-nums text-accent-gold">
          {sets.map(set => `${SIDE_SHORT[set.side] ? SIDE_SHORT[set.side] + ' ' : ''}${set.weight ?? 0} kg × ${set.reps}`).join(' · ')}
        </span>
      </p>
      {next && (
        <p className="text-text-muted">
          Next: <span className="font-semibold text-success">{next.text}</span>
        </p>
      )}
    </div>
  );
}

function Today() {

   const [plans, setPlans] = useState([]);
   const [currentPlan, setCurrentPlan] = useState(null);
   const [exerciseIndex, setExerciseIndex] = useState(0); // which exercise is on screen
   const [showList, setShowList] = useState(false); // the "jump to exercise" list
   const [completedSets, setCompletedSets] = useState([]);
   const [weeklySets, setWeeklySets] = useState({}); // { quadriceps: 4, ... } this week, for the list bars
   const [sessionId, setSessionId] = useState(null); // null until the first set is logged
   const [startedAt, setStartedAt] = useState(null); // ISO time of the first set, null until then
   const [confirmFinish, setConfirmFinish] = useState(false); // 2-tap: first tap asks, second saves
   const [summary, setSummary] = useState(null); // { duration, sets } after Finish
   const [saving, setSaving] = useState(false); // blocks double taps while a set is being saved
   const [restEndsAt, setRestEndsAt] = useState(null); // timestamp when the rest ends, null = no rest
   const closeRest = useCallback(() => setRestEndsAt(null), []);
   const [editingId, setEditingId] = useState(null); // id of the set open for editing
   const [error, setError] = useState('');
   const [loading, setLoading] = useState(true);
   
   useEffect(() => {
     loadToday()
       .then(({ plans, plan, session, sets }) => {
         setPlans(plans);
         if (!plan) return;
         setCurrentPlan(plan);
         setSessionId(session.id);
         setStartedAt(session.started_at);
         setCompletedSets(sets);
         // Open the exercise of the last logged set.
         const lastName = sets.at(-1)?.exercise_name;
         const lastIndex = plan.exercises.findIndex(e => e.exercise_name === lastName);
         setExerciseIndex(Math.max(lastIndex, 0));
       })
       .catch(() => setError('Could not load your data. Is the server running?'))
       .finally(() => setLoading(false));
   }, []);

   // Read again each time the list opens, so the sets logged a minute ago are in the bars.
   useEffect(() => {
     if (!showList) return;
     const { from, to } = thisWeek();
     getWeeklyVolume(from, to)
       .then(rows => setWeeklySets(Object.fromEntries(rows.map(r => [r.muscle, r.sets]))))
       .catch(() => {}); // bars are extra information: the list works without them
   }, [showList]);

   // Creates the session if the workout has not started yet. Used by the Start button
   // (the warm-up counts) and by the first logged set (if Start was never pressed).
   async function ensureSession() {
     if (sessionId) return sessionId;
     const now = new Date();
     const session = await createSession({
       date: today(),
       plan_id: currentPlan.id,
       started_at: now.toISOString(),
     });
     setSessionId(session.id);
     setStartedAt(now.toISOString());
     return session.id;
   }

   async function startWorkout() {
     setSaving(true);
     setError('');
     try {
       await ensureSession();
     } catch {
       setError('Could not start the workout. Is the server running?');
     } finally {
       setSaving(false);
     }
   }

   async function saveSet(exercise, weight, reps, side) {
     setSaving(true);
     setError('');
     try {
       const id = await ensureSession();
       const saved = await logSet(id, {
         exercise_name: exercise.exercise_name,
         muscle_group: exercise.muscle_group,
         weight,
         reps,
         side,
       });
       // Keep the id the server gave us: edit and delete need it.
       setCompletedSets(sets => [...sets, { id: saved.id, exercise_name: exercise.exercise_name, weight, reps, side }]);
       setRestEndsAt(Date.now() + exercise.rest_seconds * 1000);
       return true;
     } catch {
       setError('Could not save the set. Is the server running?');
       return false;
     } finally {
       setSaving(false);
     }
   }

   // Change the screen only after the server confirmed.
   async function editSet(setId, weight, reps) {
     setSaving(true);
     setError('');
     try {
       await updateSet(setId, { weight, reps });
       setCompletedSets(sets => sets.map(s => (s.id === setId ? { ...s, weight, reps } : s)));
       setEditingId(null);
     } catch {
       setError('Could not change the set. Is the server running?');
     } finally {
       setSaving(false);
     }
   }

   async function removeSet(setId) {
     setSaving(true);
     setError('');
     try {
       await deleteSet(setId);
       setCompletedSets(sets => sets.filter(s => s.id !== setId));
       setEditingId(null);
     } catch {
       setError('Could not delete the set. Is the server running?');
     } finally {
       setSaving(false);
     }
   }

   async function finishWorkout() {
     setSaving(true);
     setError('');
     try {
       const finishedAt = new Date();
       await finishSession(sessionId, finishedAt.toISOString());
       // Old rows may have no start time: then there is no duration to show.
       setSummary({ duration: startedAt ? formatDuration(finishedAt - new Date(startedAt)) : null, sets: completedSets.length });
     } catch {
       setError('Could not finish the workout. Is the server running?');
     } finally {
       setSaving(false);
       setConfirmFinish(false);
     }
   }

   // Back from the summary to the plan list, ready for a new workout.
   function startOver() {
     setSummary(null);
     setCurrentPlan(null);
     setSessionId(null);
     setStartedAt(null);
     setCompletedSets([]);
     setRestEndsAt(null);
   }

   // Show nothing until we know whether there is a workout to continue.
   if (loading) return null;

   if (summary) {
     return (
       <main className="mx-auto max-w-md px-5 pt-14 pb-28">
         <h1 className="font-display text-6xl font-black uppercase leading-[0.9]">
           Workout <span className="text-accent-gold">done</span>
         </h1>
         {summary.duration && <p className="mt-6 font-display text-5xl font-black tabular-nums">{summary.duration}</p>}
         <p className="mt-2 text-lg text-text-muted">{summary.sets} {summary.sets === 1 ? 'set' : 'sets'} logged</p>
         <button type="button" onClick={startOver}
           className="mt-10 h-14 w-full rounded-2xl bg-accent-gold font-display text-xl font-bold uppercase text-background">
           Back to plans
         </button>
       </main>
     );
   }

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
   // [[muscle, [{ e, i }, ...]], ...] from head to toe (shoulders, biceps, triceps, chest, ...)
   const muscleGroups = groupByMuscle(
     exercises.map((e, i) => ({ e, i })),
     ({ e }) => e.muscle_group,
   );
   const arrowStyle ='flex h-12 w-24 items-center justify-center rounded-2xl border-2 border-border bg-surface transition active:scale-95 disabled:opacity-30';

   return (
     <main className="mx-auto flex h-dvh max-w-md flex-col px-5 pt-3 pb-20">
       <div className="flex items-center justify-between gap-2">
         <p className="min-w-0 text-sm font-semibold uppercase tracking-widest text-text-muted">
           {currentPlan.name} · {currentPlan.label}
           {startedAt && <span className="block normal-case tracking-normal"><WorkoutClock startedAt={startedAt} /></span>}
         </p>
         {!sessionId && (
           <button type="button" disabled={saving} onClick={startWorkout}
             className="h-10 shrink-0 rounded-xl bg-accent-gold px-4 text-sm font-semibold uppercase tracking-wider text-background disabled:opacity-50">
             Start workout
           </button>
         )}
         {sessionId && (
           <button type="button" disabled={saving}
             onClick={() => (confirmFinish ? finishWorkout() : setConfirmFinish(true))}
             onBlur={() => setConfirmFinish(false)}
             className={`h-10 shrink-0 rounded-xl border-2 px-4 text-sm font-semibold uppercase tracking-wider transition ${confirmFinish ? 'border-success bg-success text-background' : 'border-border bg-surface text-text-muted'}`}>
             {confirmFinish ? 'Tap to finish' : 'Finish'}
           </button>
         )}
       </div>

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
         <h2 className="flex items-center justify-between gap-2 font-display text-3xl font-black uppercase leading-tight">
           <button type="button" onClick={() => setShowList(true)} className="flex items-center gap-2 text-left uppercase">
             {exercise.exercise_name}
             <ChevronDown className="shrink-0 text-accent-gold" size={28} />
           </button>
           <ExerciseInfo name={exercise.exercise_name} />
         </h2>
         <LastTime key={exercise.exercise_name} exerciseName={exercise.exercise_name} />

         <ol className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">
           {exerciseSets.length === 0 && <li className="text-text-muted">No sets yet.</li>}
           {exerciseSets.map((set, i) => (
             <SetRow
               key={set.id}
               set={set}
               number={i + 1}
               editing={editingId === set.id}
               disabled={saving}
               onOpen={() => setEditingId(set.id)}
               onClose={() => setEditingId(null)}
               onSave={(weight, reps) => editSet(set.id, weight, reps)}
               onDelete={() => removeSet(set.id)}
             />
           ))}
         </ol>
       </div>

       <div className="pt-2">
         {error && <p role="alert" className="mb-3 text-accent-orange">{error}</p>}
         {restEndsAt && (
           <RestTimer
             endsAt={restEndsAt}
             onAdjust={(seconds) => setRestEndsAt(t => t + seconds * 1000)}
             onClose={closeRest}
           />
         )}
         {/* key: each exercise gets its own inputs, so typed numbers don't carry over */}
         <SetLogger
           key={exercise.id}
           disabled={saving}
           onDone={(weight, reps, side) => saveSet(exercise, weight, reps, side)}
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
             {/* Grouped by muscle, head to toe, for the list only; `i` stays the index in the plan, so the arrows keep the plan order */}
             {muscleGroups.map(([muscle, items]) => (
               <section key={muscle} className="mt-4">
                 <MuscleBar muscle={muscle} value={weeklySets[muscle] ?? 0} variant="heading" />
                 <ul className="mt-1 space-y-2">
                   {items.map(({ e, i }) => {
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
               </section>
             ))}
           </div>
         </div>
       )}
     </main>
   );
}

export default Today

