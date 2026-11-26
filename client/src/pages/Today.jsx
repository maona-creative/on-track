import { useState, useEffect } from 'react';
import { getPlans } from '../services/api';

function SetLogger({ onDone }) {
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  return (
    <div>
      <input type="number" placeholder="kg" value={weight}
        onChange={(e) => setWeight(e.target.value)} />
      <input type="number" placeholder="reps" value={reps}
        onChange={(e) => setReps(e.target.value)} />
      <button type="button" onClick={() => {
        onDone(Number(weight), Number(reps));
        setWeight('');
        setReps('');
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
   
   useEffect(() => {
     getPlans().then(setPlans);
   }, []);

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
     {currentPlan.exercises.map(exercise => (
      <div key={exercise.id}>
       <h3>{exercise.exercise_name}</h3>
       {completedSets
        .filter(set => set.exercise_id === exercise.id)
        .map((set, i) => (
         <div key={i}>Set {i + 1}: {set.weight} kg × {set.reps}</div>
        ))}
       <SetLogger
        onDone={(weight, reps) =>
         setCompletedSets([...completedSets, { exercise_id: exercise.id, weight, reps }])
        }
       />
      </div>
     ))}
    </div>
   );
   
   
    
}

export default Today

