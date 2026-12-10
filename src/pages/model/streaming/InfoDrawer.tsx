import { useEffect, useState } from 'react';
import { X, Check, Loader as Loader2 } from 'lucide-react';
import {
  CONTACT_PREF_OPTIONS,
  type StreamingInfo,
} from '@/lib/modelStreaming';

interface InfoDrawerProps {
  open: boolean;
  info: StreamingInfo;
  onClose: () => void;
  onSave: (info: StreamingInfo) => boolean;
}

const FIELD_CLASS =
  'min-h-[52px] w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-base text-white placeholder:text-[#555555] outline-none transition-colors focus:border-[#FF1493]/60';

export default function InfoDrawer({ open, info, onClose, onSave }: InfoDrawerProps) {
  const [draft, setDraft] = useState<StreamingInfo>(info);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(info);
      setSaved(false);
      setError(null);
    }
  }, [open, info]);

  if (!open) return null;

  const save = () => {
    setSaving(true);
    setError(null);
    const ok = onSave({
      stageName: draft.stageName.trim(),
      timezone: draft.timezone.trim(),
      languages: draft.languages.trim(),
      vibeTags: draft.vibeTags.trim(),
      contactPref: draft.contactPref.trim(),
    });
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
        aria-label="My streaming info"
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#0A0A0A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="text-2xl font-bold text-white">My Info</h2>
            <p className="mt-1 text-sm text-[#888888]">Your streaming profile — shown to our team, not fans.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close my info"
            className="rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {info.stageName === '' && draft.stageName === '' && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#111111] p-5 text-center">
              <p className="text-sm leading-relaxed text-[#888888]">
                This is empty right now — fill in whatever you already know and save. You can update it
                any time.
              </p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">Stage Name</label>
            <input
              className={FIELD_CLASS}
              placeholder="e.g. Sara"
              value={draft.stageName}
              onChange={(e) => setDraft({ ...draft, stageName: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">Timezone</label>
            <input
              className={FIELD_CLASS}
              placeholder="e.g. CET (Europe/Berlin)"
              value={draft.timezone}
              onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
            />
            <button
              onClick={() => setDraft({ ...draft, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || draft.timezone })}
              className="mt-2 text-xs text-[#FF1493] hover:underline"
            >
              Use my device timezone
            </button>
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">Languages Spoken</label>
            <input
              className={FIELD_CLASS}
              placeholder="e.g. English, Spanish"
              value={draft.languages}
              onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">Bio / Vibe Tags</label>
            <textarea
              className={FIELD_CLASS + ' min-h-[90px] resize-y'}
              placeholder="e.g. cozy, playful, gamer girl, late-night chats"
              value={draft.vibeTags}
              onChange={(e) => setDraft({ ...draft, vibeTags: e.target.value })}
            />
            <p className="mt-2 text-xs text-[#666666]">Short words that describe your energy on stream.</p>
          </div>

          <div>
            <label className="mb-2 block text-base font-semibold text-[#888888]">
              Emergency / Manager Contact Preference
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CONTACT_PREF_OPTIONS.map((option) => {
                const active = draft.contactPref === option;
                return (
                  <button
                    key={option}
                    onClick={() => setDraft({ ...draft, contactPref: active ? '' : option })}
                    className={
                      'min-h-[48px] rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ' +
                      (active
                        ? 'border-[#FF1493] bg-[#FF1493]/15 text-[#FF1493]'
                        : 'border-white/10 bg-black/40 text-[#888888] hover:border-white/25 hover:text-white')
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#666666]">How your manager should reach you if a stream goes down.</p>
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            onClick={save}
            disabled={saving}
            className={
              'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed ' +
              (saved ? 'bg-emerald-500 text-white' : 'bg-[#FF1493] text-white')
            }
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : saved ? (
              <Check size={18} />
            ) : null}
            {saved ? 'Saved' : saving ? 'Saving...' : 'Save My Info'}
          </button>
        </div>
      </aside>
    </div>
  );
}
