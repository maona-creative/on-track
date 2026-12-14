import { useState, useEffect } from 'react';
import { getMeasurements, saveMeasurements } from '../services/api';

const TAPE_FIELDS = [
  { key: 'neck', label: 'Neck' },
  { key: 'chest', label: 'Chest' },
  { key: 'under_chest', label: 'Under chest' },
  { key: 'arms', label: 'Arms' },
  { key: 'belly', label: 'Belly' },
  { key: 'hips', label: 'Hips' },
  { key: 'thighs', label: 'Thighs' },
  { key: 'calf', label: 'Calf' },
];

// Local date as YYYY-MM-DD (toISOString would give the UTC date).
function today() {
  return new Date().toLocaleDateString('en-CA');
}

function MeasurementForm({ onSaved }) {
  const isSunday = new Date().getDay() === 0;
  const [showTape, setShowTape] = useState(isSunday);
  const [values, setValues] = useState({ weight: '', neck: '', chest: '', under_chest: '', arms: '', belly: '', hips: '', thighs: '', calf: '' });
  const [status, setStatus] = useState('');

  // Show what is already saved for today, so a second save is an edit.
  useEffect(() => {
    getMeasurements().then(rows => {
      const row = rows.find(r => r.date === today());
      if (row) {
        setValues(Object.fromEntries(Object.keys(values).map(k => [k, row[k] ?? ''])));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(key, value) {
    setValues(prev => ({ ...prev, [key]: value }));
    setStatus('');
  }

  async function handleSave() {
    // Empty input -> null, so the server keeps the old value.
    const body = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v === '' ? null : Number(v)])
    );
    try {
      await saveMeasurements(today(), body);
      setStatus('Saved');
      onSaved();
    } catch {
      setStatus('Could not save, try again');
    }
  }

  const inputClass = 'w-full bg-transparent text-center font-display text-3xl font-bold tabular-nums outline-none placeholder:text-border [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';
  const boxClass = 'block rounded-2xl border-2 border-border bg-surface px-3 pt-1 focus-within:border-accent-gold';
  const labelClass = 'block text-center text-sm font-semibold uppercase tracking-widest text-text-muted';

  return (
    <div className="space-y-3">
      <label className={boxClass}>
        <span className={labelClass}>Weight, kg</span>
        <input type="number" inputMode="decimal" placeholder="–" value={values.weight}
          onChange={(e) => update('weight', e.target.value)} className={inputClass} />
      </label>

      <button type="button" onClick={() => setShowTape(!showTape)}
        className="w-full text-sm font-semibold uppercase tracking-widest text-text-muted">
        {showTape ? 'Hide tape measurements' : 'Add tape measurements'}
      </button>

      {showTape && (
        <div className="grid grid-cols-2 gap-3">
          {TAPE_FIELDS.map(f => (
            <label key={f.key} className={boxClass}>
              <span className={labelClass}>{f.label}, cm</span>
              <input type="number" inputMode="decimal" placeholder="–" value={values[f.key]}
                onChange={(e) => update(f.key, e.target.value)} className={inputClass} />
            </label>
          ))}
        </div>
      )}

      <button type="button" onClick={handleSave}
        className="h-14 w-full rounded-2xl bg-accent-gold font-display text-2xl font-black uppercase tracking-wider text-background transition active:scale-[0.97]">
        Save
      </button>
      {status && <p className="text-center text-sm text-text-muted">{status}</p>}
    </div>
  );
}

function formatDay(date) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// Weight line for the last 30 days. Plain SVG: x = day, y = kg.
function WeightChart({ rows }) {
  // Date of the dot under the mouse (or last tapped on a phone); null = none.
  const [activeDate, setActiveDate] = useState(null);

  const from = new Date();
  from.setDate(from.getDate() - 29);
  const fromStr = from.toLocaleDateString('en-CA');

  // Rows come newest first; the chart needs oldest first.
  const points = rows
    .filter(r => r.weight !== null && r.date >= fromStr)
    .reverse();

  if (points.length < 2) {
    return (
      <p className="rounded-2xl bg-surface p-4 text-center text-text-muted">
        Add your weight on at least two days to see the chart.
      </p>
    );
  }

  const W = 320, H = 160, PAD = 24;
  const DAY = 24 * 60 * 60 * 1000;
  const t0 = new Date(`${fromStr}T00:00`).getTime();
  const weights = points.map(p => p.weight);
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const range = max - min || 1;

  const x = (date) => PAD + ((new Date(`${date}T00:00`).getTime() - t0) / (29 * DAY)) * (W - 2 * PAD);
  const y = (kg) => H - PAD - ((kg - min) / range) * (H - 2 * PAD);

  const first = points[0];
  const last = points[points.length - 1];
  const change = last.weight - first.weight;
  const active = points.find(p => p.date === activeDate);

  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-4xl font-black tabular-nums">{last.weight} kg</span>
        <span className="text-sm font-semibold text-text-muted">
          {change > 0 ? '+' : ''}{change.toFixed(1)} kg in 30 days
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full">
        <polyline fill="none" stroke="var(--color-accent-gold)" strokeWidth="2.5" strokeLinejoin="round"
          points={points.map(p => `${x(p.date)},${y(p.weight)}`).join(' ')} />
        {points.map(p => (
          <g key={p.date} className="cursor-pointer"
            onMouseEnter={() => setActiveDate(p.date)} onMouseLeave={() => setActiveDate(null)}
            onClick={() => setActiveDate(p.date)}>
            {/* big invisible circle = easy to tap with a finger */}
            <circle cx={x(p.date)} cy={y(p.weight)} r="14" fill="transparent" />
            <circle cx={x(p.date)} cy={y(p.weight)} r={p.date === activeDate ? 6 : 3.5}
              fill="var(--color-accent-gold)" stroke={p.date === activeDate ? 'var(--color-text)' : 'none'} strokeWidth="2" />
          </g>
        ))}
        {active && (
          <text x={x(active.date)} y={y(active.weight) < 30 ? y(active.weight) + 22 : y(active.weight) - 12}
            textAnchor={x(active.date) > W / 2 ? 'end' : 'start'}
            fill="var(--color-text)" fontSize="13" fontWeight="600">
            {active.weight} kg · {formatDay(active.date)}
          </text>
        )}
        <text x={PAD} y={12} fill="var(--color-text-muted)" fontSize="11">{max} kg</text>
        <text x={PAD} y={H - 4} fill="var(--color-text-muted)" fontSize="11">{min} kg</text>
        <text x={W - PAD} y={H - 4} fill="var(--color-text-muted)" fontSize="11" textAnchor="end">{formatDay(last.date)}</text>
      </svg>
    </div>
  );
}

function Progress() {
  const [rows, setRows] = useState([]);

  function load() {
    getMeasurements().then(setRows);
  }

  // Load on mount; the form calls load() again after each save.
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-md space-y-6 p-4 pb-24">
      <h1 className="font-display text-3xl font-black uppercase tracking-wider">Progress</h1>
      <WeightChart rows={rows} />
      <MeasurementForm onSaved={load} />
    </div>
  );
}

export default Progress;
