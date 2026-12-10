import { useEffect, useState } from 'react';
import { X, Check, Loader as Loader2 } from 'lucide-react';
import { EMPTY_SPACE, type SpaceChecklist } from '@/lib/modelStreaming';

interface SpaceDrawerProps {
  open: boolean;
  space: SpaceChecklist;
  onClose: () => void;
  onSave: (space: SpaceChecklist) => boolean;
}

const CHECKS: { key: keyof Omit<SpaceChecklist, 'roomNotes'>; title: string; hint: string }[] = [
  {
    key: 'roomSetup',
    title: 'Room Setup / Background',
    hint: 'Tidy space, nothing personal visible, backdrop looks good on camera',
  },
  {
    key: 'lightingCamera',
    title: 'Lighting & Camera Check',
    hint: 'Ring light or soft lamp on, camera angle tested, lens wiped clean',
  },
  {
    key: 'toyConnected',
    title: 'Interactive Toy Status',
    hint: 'e.g. Lovense connected to the platform and responding to tips',
  },
  {
    key: 'internetAudio',
    title: 'Internet & Audio Check',
    hint: 'Speed test passed, mic level good, no background noise',
  },
];

export default function SpaceDrawer({ open, space, onClose, onSave }: SpaceDrawerProps) {
  const [draft, setDraft] = useState<SpaceChecklist>(space);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(space);
      setSaved(false);
      setError(null);
    }
  }, [open, space]);

  if (!open) return null;

  const doneCount = CHECKS.filter((c) => draft[c.key]).length;
  const pristine = draft === space || JSON.stringify(draft) === JSON.stringify(space);

  const save = () => {
    setSaving(true);
    setError(null);
    const ok = onSave({ ...draft, roomNotes: draft.roomNotes.trim() });
    setSaving(false);
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } else {
      setError('Could not save — your device storage may be full.');
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="My space checklist"
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#0A0A0A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="text-2xl font-bold text-white">My Space</h2>
            <p className="mt-1 text-sm text-[#888888]">Your streaming setup & room checklist.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close my space"
            className="rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white">
                {doneCount} of {CHECKS.length} ready
              </span>
              <span className="text-sm text-[#FF1493]">
                {Math.round((doneCount / CHECKS.length) * 100)}%
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#FF1493] transition-all duration-500"
                style={{ width: (doneCount / CHECKS.length) * 100 + '%' }}
              />
            </div>
          </div>

          <div className="space-y-3">
            {CHECKS.map((check) => {
              const active = draft[check.key];
              return (
                <button
                  key={check.key}
                  onClick={() => setDraft({ ...draft, [check.key]: !active })}
                  className={
                    'flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-colors ' +
                    (active
                      ? 'border-emerald-400/40 bg-emerald-400/5'
                      : 'border-white/10 bg-[#0A0A0A] hover:border-[#FF1493]/50')
                  }
                >
                  <span
                    className={
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ' +
                      (active ? 'border-emerald-400 bg-emerald-400/20 text-emerald-400' : 'border-white/20 text-transparent')
                    }
                  >
                    <Check size={15} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-white">{check.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-[#888888]">{check.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">Quick Room Notes</label>
            <textarea
              className={
                'min-h-[110px] w-full resize-y rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-base text-white placeholder:text-[#555555] outline-none transition-colors focus:border-[#FF1493]/60' +
                (draft.roomNotes === EMPTY_SPACE.roomNotes ? '' : '')
              }
              placeholder="e.g. Tripod needs a new clamp — book daytime slots until fixed"
              value={draft.roomNotes}
              onChange={(e) => setDraft({ ...draft, roomNotes: e.target.value })}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            onClick={save}
            disabled={saving || pristine}
            className={
              'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ' +
              (saved ? 'bg-emerald-500 text-white' : 'bg-[#FF1493] text-white')
            }
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : saved ? (
              <Check size={18} />
            ) : null}
            {saved ? 'Saved' : saving ? 'Saving...' : 'Save My Space'}
          </button>
        </div>
      </aside>
    </div>
  );
}
