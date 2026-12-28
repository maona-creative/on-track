import { useEffect, useState } from 'react';
import { getWeeklyVolume } from '../services/api';
import { MUSCLE_GROUPS } from '../utils/muscles';
import { last7Days } from '../utils/week';
import MuscleBar from './MuscleBar';

function WeeklyMuscles() {
  const [week] = useState(last7Days);
  const [sets, setSets] = useState({}); // { quadriceps: 4, glutes: 8, ... }

  useEffect(() => {
    getWeeklyVolume(week.from, week.to).then((rows) => {
      setSets(Object.fromEntries(rows.map((r) => [r.muscle, r.sets])));
    });
  }, [week]);

  const range = `${week.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${week.end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;

  return (
    <section className="space-y-4 rounded-2xl border-2 border-border bg-surface p-4">
      <div>
        <h2 className="font-display text-2xl font-black uppercase tracking-wider">Last 7 days</h2>
        <p className="text-sm text-text-muted">
          {range} · sets per muscle, helper muscles count less. 8+ sets is a good week.
        </p>
      </div>

      {MUSCLE_GROUPS.map((group) => (
        <div key={group.name}>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-accent-orange">{group.name}</h3>
          <ul className="mt-1 space-y-2">
            {group.muscles.map((muscle) => (
              <li key={muscle}><MuscleBar muscle={muscle} value={sets[muscle] ?? 0} /></li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default WeeklyMuscles;
