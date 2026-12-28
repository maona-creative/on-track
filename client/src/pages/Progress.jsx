import { useState, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Plus, X } from 'lucide-react';
import { getMeasurements, saveMeasurements } from '../services/api';
import WeeklyMuscles from '../components/WeeklyMuscles';

const TAPE_FIELDS = [
  { key: 'neck', label: 'Neck' },
  { key: 'chest', label: 'Chest' },
  { key: 'under_chest', label: 'Under chest' },
  { key: 'arms', label: 'Arms' },
  { key: 'waist', label: 'Waist' },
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
  const [values, setValues] = useState({ weight: '', neck: '', chest: '', under_chest: '', arms: '', waist: '', belly: '', hips: '', thighs: '', calf: '' });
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

const DAY = 24 * 60 * 60 * 1000;

function dayNumber(date) {
  return new Date(`${date}T00:00`).getTime() / DAY;
}

// Generic line chart. points = [{ date, value }], oldest first.
// x = position between domainStart and domainEnd (dates), y = value.
function LineChart({ points, domainStart, domainEnd, unit, changeText, pointLabel }) {
  // Date of the dot under the mouse (or last tapped on a phone); null = none.
  const [activeDate, setActiveDate] = useState(null);

  const W = 320, H = 170, PAD_X = 44, PAD_Y = 24;
  const values = points.map(p => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const span = dayNumber(domainEnd) - dayNumber(domainStart) || 1;

  const x = (date) => PAD_X + ((dayNumber(date) - dayNumber(domainStart)) / span) * (W - 2 * PAD_X);
  const y = (v) => H - PAD_Y - ((v - min) / range) * (H - 2 * PAD_Y);

  const last = points[points.length - 1];
  const active = points.find(p => p.date === activeDate);

  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-display text-4xl font-black tabular-nums">{last.value} {unit}</span>
        <span className="text-sm font-semibold text-text-muted">{changeText}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full">
        {/* thin lines at the highest and lowest value, labeled on the left */}
        {[max, min].map(v => (
          <g key={v}>
            <line x1={PAD_X} x2={W - PAD_X} y1={y(v)} y2={y(v)} stroke="var(--color-border)" strokeDasharray="3 4" />
            <text x={PAD_X - 8} y={y(v) + 4} textAnchor="end" fill="var(--color-text-muted)" fontSize="11">{v}</text>
          </g>
        ))}
        <polyline fill="none" stroke="var(--color-accent-gold)" strokeWidth="2.5" strokeLinejoin="round"
          points={points.map(p => `${x(p.date)},${y(p.value)}`).join(' ')} />
        {points.map(p => (
          <g key={p.date} className="cursor-pointer"
            onMouseEnter={() => setActiveDate(p.date)} onMouseLeave={() => setActiveDate(null)}
            onClick={() => setActiveDate(p.date)}>
            {/* big invisible circle = easy to tap with a finger */}
            <circle cx={x(p.date)} cy={y(p.value)} r="14" fill="transparent" />
            <circle cx={x(p.date)} cy={y(p.value)} r={p.date === activeDate ? 6 : 3.5}
              fill="var(--color-accent-gold)" stroke={p.date === activeDate ? 'var(--color-text)' : 'none'} strokeWidth="2" />
          </g>
        ))}
        {active && (
          <text x={x(active.date)} y={y(active.value) < 40 ? y(active.value) + 22 : y(active.value) - 12}
            textAnchor={x(active.date) > W / 2 ? 'end' : 'start'}
            fill="var(--color-text)" fontSize="13" fontWeight="600">
            {pointLabel(active)}
          </text>
        )}
        <text x={PAD_X} y={H - 4} fill="var(--color-text-muted)" fontSize="11">{formatDay(domainStart)}</text>
        <text x={W - PAD_X} y={H - 4} fill="var(--color-text-muted)" fontSize="11" textAnchor="end">{formatDay(domainEnd)}</text>
      </svg>
    </div>
  );
}

function EmptyNote({ children }) {
  return <p className="rounded-2xl bg-surface p-4 text-center text-text-muted">{children}</p>;
}

// Weight for the last 30 days.
function WeightChart({ rows }) {
  const from = new Date();
  from.setDate(from.getDate() - 29);
  const fromStr = from.toLocaleDateString('en-CA');

  // Rows come newest first; the chart needs oldest first.
  const points = rows
    .filter(r => r.weight !== null && r.date >= fromStr)
    .reverse()
    .map(r => ({ date: r.date, value: r.weight }));

  if (points.length < 2) {
    return <EmptyNote>Add your weight on at least two days to see the chart.</EmptyNote>;
  }

  const change = points[points.length - 1].value - points[0].value;
  return (
    <LineChart points={points} domainStart={fromStr} domainEnd={today()} unit="kg"
      changeText={`${change > 0 ? '+' : ''}${change.toFixed(1)} kg in 30 days`}
      pointLabel={p => `${p.value} kg · ${formatDay(p.date)}`} />
  );
}

// Sunday of the week this date is in (the week is Sunday-Saturday).
function weekStart(date) {
  const d = new Date(`${date}T00:00`);
  d.setDate(d.getDate() - d.getDay());
  return d.toLocaleDateString('en-CA');
}

// Groups rows by week: the latest value of each body part entered that week,
// and the change since the last earlier week that has this part.
function buildWeeks(rows) {
  const weeks = new Map();
  // Oldest first, so a later entry in the same week overwrites an earlier one.
  for (const row of [...rows].reverse()) {
    const start = weekStart(row.date);
    const week = weeks.get(start) || { start, values: {} };
    for (const f of TAPE_FIELDS) {
      if (row[f.key] !== null) week.values[f.key] = row[f.key];
    }
    weeks.set(start, week);
  }

  const lastSeen = {};   // part -> its value in the most recent earlier week
  const result = [];
  for (const week of [...weeks.values()].sort((a, b) => a.start.localeCompare(b.start))) {
    const items = [];
    for (const f of TAPE_FIELDS) {
      const value = week.values[f.key];
      if (value === undefined) continue;
      const change = lastSeen[f.key] === undefined ? null : value - lastSeen[f.key];
      lastSeen[f.key] = value;
      items.push({ ...f, value, change });
    }
    if (items.length > 0) result.push({ start: week.start, items });
  }
  return result.reverse();   // newest week first
}

// One body part over the weeks (one point per week), picked with the buttons.
function BodyPartChart({ rows }) {
  const [partKey, setPartKey] = useState(TAPE_FIELDS[0].key);
  const part = TAPE_FIELDS.find(f => f.key === partKey);

  // buildWeeks gives newest first; reverse for the chart. Keep weeks that have this part.
  const points = buildWeeks(rows).reverse()
    .map(week => ({ date: week.start, item: week.items.find(i => i.key === partKey) }))
    .filter(p => p.item)
    .map(p => ({ date: p.date, value: p.item.value }));

  let content;
  if (points.length < 2) {
    content = <EmptyNote>Measure {part.label.toLowerCase()} in at least two different weeks to see the chart.</EmptyNote>;
  } else {
    const change = points[points.length - 1].value - points[0].value;
    content = (
      <LineChart key={partKey} points={points} domainStart={points[0].date} domainEnd={points[points.length - 1].date}
        unit="cm" changeText={`${change > 0 ? '+' : ''}${change.toFixed(1)} cm since ${formatDay(points[0].date)}`}
        pointLabel={p => `${p.value} cm · week of ${formatDay(p.date)}`} />
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="font-display text-2xl font-black uppercase tracking-wider">Tape measurements</h2>
      <div className="flex flex-wrap gap-2">
        {TAPE_FIELDS.map(f => (
          <button key={f.key} type="button" onClick={() => setPartKey(f.key)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${f.key === partKey ? 'bg-accent-gold text-background' : 'bg-surface text-text-muted'}`}>
            {f.label}
          </button>
        ))}
      </div>
      {content}
    </div>
  );
}

function Progress() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);

  function load() {
    getMeasurements().then(setRows);
  }

  // Load on mount; the form calls load() again after each save.
  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-md space-y-6 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-black uppercase tracking-wider">Progress</h1>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className="flex h-11 items-center gap-1 rounded-2xl bg-accent-gold px-4 font-display text-xl font-black uppercase tracking-wider text-background transition active:scale-[0.97]">
            <Plus size={20} strokeWidth={3} /> Add
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
            {/* Bottom sheet. The form mounts when it opens, so it loads today's values each time. */}
            <Dialog.Content aria-describedby={undefined}
              className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90svh] max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-border bg-background p-4 pb-8">
              <div className="mb-3 flex items-center justify-between">
                <Dialog.Title className="font-display text-2xl font-black uppercase tracking-wider">Add measurements</Dialog.Title>
                <Dialog.Close className="p-2 text-text-muted" aria-label="Close"><X size={22} /></Dialog.Close>
              </div>
              <MeasurementForm onSaved={() => { load(); setOpen(false); }} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <WeeklyMuscles />
      <WeightChart rows={rows} />
      <BodyPartChart rows={rows} />
    </div>
  );
}

export default Progress;
