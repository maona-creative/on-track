import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Info, X } from 'lucide-react';
import { getExerciseInfo } from '../services/api';
import { muscleLabel } from '../utils/muscles';

// "i" button next to an exercise name. Opens a bottom sheet with the steps,
// the muscles and the common mistakes. Loads only when the sheet opens.
function ExerciseInfo({ name }) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing

  useEffect(() => {
    if (!open) return;
    let ignore = false;
    getExerciseInfo(name)
      .then((data) => { if (!ignore) { setInfo(data); setStatus('ready'); } })
      .catch(() => { if (!ignore) setStatus('missing'); }); // 404 = not in the library
    return () => { ignore = true; };
  }, [open, name]);

  const steps = info?.instructions?.split('\n').filter(Boolean) ?? [];
  // "Rounding the back. Using momentum." -> two bullets
  const mistakes = info?.common_mistakes?.split(/(?<=\.)\s+/).filter(Boolean) ?? [];

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger aria-label={`How to do ${name}`} className="shrink-0 p-2 text-accent-gold">
        <Info size={26} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60" />
        <Dialog.Content aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[85svh] max-w-md overflow-y-auto rounded-t-3xl border-t-2 border-border bg-background p-4 pb-8">
          <div className="mb-3 flex items-start justify-between gap-2">
            <Dialog.Title className="font-display text-2xl font-black uppercase leading-tight tracking-wider">{name}</Dialog.Title>
            <Dialog.Close className="p-2 text-text-muted" aria-label="Close"><X size={22} /></Dialog.Close>
          </div>

          {status === 'loading' && <p className="text-text-muted">Loading…</p>}
          {status === 'missing' && <p className="text-text-muted">No instructions for this exercise yet.</p>}

          {status === 'ready' && (
            <div className="space-y-4">
              <p className="text-sm text-text-muted">
                {info.equipment && <>{info.equipment} · </>}
                {info.muscles.map((m) => `${muscleLabel(m.muscle)}${m.factor < 1 ? ` ×${m.factor}` : ''}`).join(', ')}
              </p>
              {steps.length > 0 ? (
                <ol className="list-decimal space-y-2 pl-5">
                  {steps.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              ) : <p className="text-text-muted">No steps written yet.</p>}
              {mistakes.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-widest text-accent-orange">Common mistakes</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {mistakes.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default ExerciseInfo;
