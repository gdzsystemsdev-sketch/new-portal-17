import { useEffect, useState } from 'react';
import { X, Plus, Trash2, Lightbulb, Target, Coins, Sparkles, Loader as Loader2 } from 'lucide-react';
import type { StreamIdea } from '@/lib/modelStreaming';

interface IdeasDrawerProps {
  open: boolean;
  ideas: StreamIdea[];
  onClose: () => void;
  onAdd: (idea: Omit<StreamIdea, 'id'>) => boolean;
  onRemove: (id: string) => void;
}

const FIELD_CLASS =
  'w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-base text-white placeholder:text-[#555555] outline-none transition-colors focus:border-[#FF1493]/60';

export default function IdeasDrawer({ open, ideas, onClose, onAdd, onRemove }: IdeasDrawerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('');
  const [goal, setGoal] = useState('');
  const [tipMenu, setTipMenu] = useState('');
  const [toyPrompt, setToyPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFormOpen(false);
      setTitle('');
      setTheme('');
      setGoal('');
      setTipMenu('');
      setToyPrompt('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const save = () => {
    if (!title.trim()) {
      setError('Give your idea a title first.');
      return;
    }
    const ok = onAdd({
      title: title.trim(),
      theme: theme.trim(),
      goal: goal.trim(),
      tipMenu: tipMenu.trim(),
      toyPrompt: toyPrompt.trim(),
    });
    if (!ok) {
      setError('Could not save — your device storage may be full.');
      return;
    }
    setFormOpen(false);
    setTitle('');
    setTheme('');
    setGoal('');
    setTipMenu('');
    setToyPrompt('');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Stream ideas"
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#0A0A0A] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h2 className="text-2xl font-bold text-white">Stream Ideas</h2>
            <p className="mt-1 text-sm text-[#888888]">Themes, goals & tip menus for your next show.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close stream ideas"
            className="rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {!formOpen && (
            <button
              onClick={() => setFormOpen(true)}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-6 text-base font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Plus size={18} />
              Add My Own Idea
            </button>
          )}

          {formOpen && (
            <div className="rounded-2xl border border-[#FF1493]/40 bg-[#111111] p-5">
              <h3 className="text-base font-semibold text-white">New Stream Idea</h3>
              <div className="mt-4 space-y-3">
                <input className={FIELD_CLASS} placeholder="Idea title (e.g. Pajama Party)" value={title} onChange={(e) => setTitle(e.target.value)} />
                <textarea className={FIELD_CLASS + ' min-h-[70px] resize-y'} placeholder="Theme / vibe — what happens on stream?" value={theme} onChange={(e) => setTheme(e.target.value)} />
                <input className={FIELD_CLASS} placeholder="Room goal (e.g. 5,000 tokens)" value={goal} onChange={(e) => setGoal(e.target.value)} />
                <textarea className={FIELD_CLASS + ' min-h-[70px] resize-y'} placeholder="Tip menu ideas (e.g. 25 — wave, 99 — pick song)" value={tipMenu} onChange={(e) => setTipMenu(e.target.value)} />
                <textarea className={FIELD_CLASS + ' min-h-[60px] resize-y'} placeholder="Interactive toy prompt (optional)" value={toyPrompt} onChange={(e) => setToyPrompt(e.target.value)} />
              </div>
              {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => setFormOpen(false)}
                  className="min-h-[52px] flex-1 rounded-xl border border-white/10 bg-black/40 px-4 text-sm font-semibold text-[#888888] transition-colors hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF1493] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Loader2 size={0} className="hidden" />
                  Save Idea
                </button>
              </div>
            </div>
          )}

          {ideas.map((idea) => {
            const isSample = idea.id.startsWith('sample-idea');
            return (
              <div key={idea.id} className="rounded-2xl border border-white/10 bg-[#111111] p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-white">{idea.title}</h3>
                  {isSample ? (
                    <span className="shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] text-[#888888]">
                      Sample
                    </span>
                  ) : (
                    <button
                      onClick={() => onRemove(idea.id)}
                      aria-label={'Remove ' + idea.title}
                      className="shrink-0 rounded-lg p-1.5 text-[#666666] transition-colors hover:bg-white/5 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                {idea.theme && (
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[#888888]">
                    <Lightbulb size={14} className="mt-0.5 shrink-0 text-[#FF1493]" />
                    {idea.theme}
                  </p>
                )}
                {idea.goal && (
                  <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#888888]">
                    <Target size={14} className="mt-0.5 shrink-0 text-[#FF1493]" />
                    {idea.goal}
                  </p>
                )}
                {idea.tipMenu && (
                  <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#888888]">
                    <Coins size={14} className="mt-0.5 shrink-0 text-[#FF1493]" />
                    {idea.tipMenu}
                  </p>
                )}
                {idea.toyPrompt && (
                  <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#888888]">
                    <Sparkles size={14} className="mt-0.5 shrink-0 text-[#FF1493]" />
                    {idea.toyPrompt}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
