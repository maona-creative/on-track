import { useState, useEffect } from 'react';
import { getPlans, createSession, logSet } from '../services/api';

function SetLogger({ onDone, disabled }) {
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  return (
    <div>
      <input type="number" placeholder="kg" value={weight}
        onChange={(e) => setWeight(e.target.value)} />
      <input type="number" placeholder="reps" value={reps}
        onChange={(e) => setReps(e.target.value)} />
      <button type="button" disabled={disabled || !reps} onClick={async () => {
        const saved = await onDone(Number(weight), Number(reps));
        // Clear the inputs only if saving worked, so nothing typed is lost.
        if (saved) {
          setWeight('');
          setReps('');
        }
      }}>
        Done set
      </button>
    </div>
  );
}

function Today() {

   const [plans, setPlans] = useState([]);
   const [currentPlan, setCurrentPlan] = useState(null);
   const [completedSets, setCompletedSets] = useState([]);
   const [sessionId, setSessionId] = useState(null); // null until the first set is logged
   const [saving, setSaving] = useState(false); // blocks double taps while a set is being saved
   const [error, setError] = useState('');
   
   useEffect(() => {
     getPlans().then(setPlans);
   }, []);

   async function saveSet(exercise, weight, reps) {
     setSaving(true);
     setError('');
     try {
       let id = sessionId;
       if (!id) {
         const now = new Date();
         const session = await createSession({
           date: now.toLocaleDateString('en-CA'), // local date as YYYY-MM-DD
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
       setCompletedSets(sets => [...sets, { exercise_id: exercise.id, weight, reps }]);
       return true;
     } catch {
       setError('Could not save the set. Is the server running?');
       return false;
     } finally {
       setSaving(false);
     }
   }

   if (!currentPlan) {
    return (
    <>
     <div>
        Ready to start your day! Check your plans and get on track.
     </div>
     <div>
     {plans.map(plan => (
      <button 
      key={plan.id}
      onClick={() => setCurrentPlan(plan)}
      type="button"
      
      >
       {plan.name} - {plan.label}
       
      </button>
     ))}
     
   </div>
   </>)
   } 
   return (
    <div>
     <h2>{`Today's plan: ${currentPlan.name} - ${currentPlan.label}`}</h2>
     {error && <p role="alert">{error}</p>}
     {currentPlan.exercises.map(exercise => (
      <div key={exercise.id}>
       <h3>{exercise.exercise_name}</h3>
       {completedSets
        .filter(set => set.exercise_id === exercise.id)
        .map((set, i) => (
         <div key={i}>Set {i + 1}: {set.weight} kg × {set.reps}</div>
        ))}
       <SetLogger
        disabled={saving}
        onDone={(weight, reps) => saveSet(exercise, weight, reps)}
       />
      </div>
     ))}
    </div>
   );
   
   
    
}

export default Today

