import { SETS_FULL_BAR, muscleLabel, setsLevel } from '../utils/muscles';

const BAR_COLOR = { low: 'bg-text-muted', onTheWay: 'bg-accent-gold', enough: 'bg-success' };

// 7.5 -> "7.5", 8 -> "8", 4.75 -> "4.8"
const formatSets = (n) => String(Math.round(n * 10) / 10);

// One muscle: name, bar (full at 10 sets) and the number of sets this week.
// variant "heading" is for list headings (small orange capitals).
function MuscleBar({ muscle, value, variant = 'row' }) {
  const label = variant === 'heading'
    ? 'w-28 shrink-0 text-sm font-semibold uppercase tracking-widest text-accent-orange'
    : 'w-24 shrink-0 text-sm';
  return (
    <div className="flex items-center gap-3">
      <span className={label}>{muscleLabel(muscle)}</span>
      <div role="progressbar" aria-label={muscleLabel(muscle)} aria-valuemin={0}
        aria-valuemax={SETS_FULL_BAR} aria-valuenow={Math.min(value, SETS_FULL_BAR)}
        className="h-3 flex-1 overflow-hidden rounded-full bg-background">
        <div className={`h-full rounded-full ${BAR_COLOR[setsLevel(value)]}`}
          style={{ width: `${Math.min(value / SETS_FULL_BAR, 1) * 100}%` }} />
      </div>
      <span className="w-9 shrink-0 text-right text-sm tabular-nums text-text-muted">{formatSets(value)}</span>
    </div>
  );
}

export default MuscleBar;
