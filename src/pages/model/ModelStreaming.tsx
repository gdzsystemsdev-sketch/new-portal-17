import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarPlus,
  Folder as FolderIcon,
  Lightbulb,
  Loader as Loader2,
  PencilLine,
  Trash2,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { useModelPortal } from '@/components/ModelPortalProvider';
import { SANDBOX_CREATOR_ID } from '@/lib/creatorStore';
import { supabase } from '@/lib/supabase';
import {
  EMPTY_INFO,
  EMPTY_SPACE,
  fmtDate,
  fmtTime12,
  loadBookings,
  loadContent,
  loadIdeas,
  loadInfo,
  loadSpace,
  loadStreamingPlatforms,
  newId,
  readMediaFile,
  saveBookings,
  saveContent,
  saveIdeas,
  saveInfo,
  saveSpace,
  type ContentItem,
  type SpaceChecklist,
  type StreamBooking,
  type StreamFolderKey,
  type StreamIdea,
  type StreamingInfo,
} from '@/lib/modelStreaming';
import BookingSheet, { fmtWindow } from '@/pages/model/streaming/BookingSheet';
import FolderView from '@/pages/model/streaming/FolderView';
import IdeasDrawer from '@/pages/model/streaming/IdeasDrawer';
import InfoDrawer from '@/pages/model/streaming/InfoDrawer';
import SpaceDrawer from '@/pages/model/streaming/SpaceDrawer';

type Panel = 'folders' | 'ideas' | 'info' | 'space' | null;

const STREAM_CARDS = [
  { key: 'folders' as const, icon: FolderIcon, title: 'Content Folder', hint: 'Platform folders, photos & videos' },
  { key: 'ideas' as const, icon: Lightbulb, title: 'Stream Ideas', hint: 'Themes, goals & tip menus' },
  { key: 'info' as const, icon: UserRound, title: 'My Info', hint: 'Stage name, timezone & contacts' },
  { key: 'space' as const, icon: Video, title: 'My Space', hint: 'Room setup & equipment checks' },
];

export default function ModelStreaming() {
  const { creatorId } = useModelPortal();
  const effectiveCreatorId = creatorId ?? SANDBOX_CREATOR_ID;
  const isSandbox = effectiveCreatorId === SANDBOX_CREATOR_ID;

  const [displayName, setDisplayName] = useState('');
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [bookings, setBookings] = useState<StreamBooking[]>([]);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [ideas, setIdeas] = useState<StreamIdea[]>([]);
  const [info, setInfo] = useState<StreamingInfo>(EMPTY_INFO);
  const [space, setSpace] = useState<SpaceChecklist>(EMPTY_SPACE);
  const [loading, setLoading] = useState(true);

  const [panel, setPanel] = useState<Panel>(null);
  const [bookingSheet, setBookingSheet] = useState(false);
  const [editTarget, setEditTarget] = useState<StreamBooking | null>(null);
  const [cancelTarget, setCancelTarget] = useState<StreamBooking | null>(null);

  const [folderPlatform, setFolderPlatform] = useState<string | null>(null);
  const [folderKey, setFolderKey] = useState<StreamFolderKey | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  /* ---------- Load roster name, platforms, and all local data ---------- */

  const refreshData = useCallback((id: string) => {
    setBookings(loadBookings(id));
    setItems(loadContent(id));
    setIdeas(loadIdeas(id));
    setInfo(loadInfo(id));
    setSpace(loadSpace(id));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [creatorsRes, platformList] = await Promise.all([
        supabase.from('creators').select('id, display_name').order('created_at', { ascending: true }),
        loadStreamingPlatforms(),
      ]);
      if (cancelled) return;
      const rows = (creatorsRes.data ?? []) as { id: string; display_name: string }[];
      setDisplayName(rows.find((c) => c.id === effectiveCreatorId)?.display_name ?? '');
      setPlatforms(platformList);
      refreshData(effectiveCreatorId);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [effectiveCreatorId, refreshData]);

  const upsertBooking = (next: StreamBooking) => {
    setBookings((prev) => {
      const updated = prev.some((b) => b.id === next.id)
        ? prev.map((b) => (b.id === next.id ? next : b))
        : [...prev, next];
      updated.sort(
        (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)
      );
      saveBookings(effectiveCreatorId, updated);
      return updated;
    });
  };

  const handleConfirmBooking = (draft: {
    platforms: string[];
    weekday: string;
    date: string;
    start: string;
    end: string;
  }) => {
    setSaving(true);
    setBookError(null);
    const now = new Date().toISOString();
    const next: StreamBooking = editTarget
      ? { ...editTarget, ...draft, updated_at: now }
      : { id: newId(), ...draft, created_at: now, updated_at: now };
    upsertBooking(next);
    setSaving(false);
    setBookingSheet(false);
    setEditTarget(null);
  };

  const handleCancelBooking = () => {
    if (!cancelTarget) return;
    setBookings((prev) => {
      const updated = prev.filter((b) => b.id !== cancelTarget.id);
      saveBookings(effectiveCreatorId, updated);
      return updated;
    });
    setCancelTarget(null);
  };

  /* ---------- Content uploads (object URLs / small data URLs) ---------- */

  const handleUpload = async (folder: StreamFolderKey, files: FileList | null) => {
    if (!folderPlatform || !files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    const now = new Date().toISOString();
    const read: ContentItem[] = [];
    const names: string[] = [];
    for (const file of Array.from(files)) {
      const result = await readMediaFile(file);
      if (!result.persisted) names.push(file.name);
      read.push({
        id: newId(),
        platform: folderPlatform,
        folder,
        kind: result.kind,
        name: result.name,
        size: result.size,
        src: result.src,
        persisted: result.persisted,
        created_at: now,
      });
    }
    setUploading(false);
    if (read.length === 0) {
      setUploadError('Could not read those files. Please try again.');
      return;
    }
    setItems((prev) => {
      const next = [...prev, ...read];
      saveContent(effectiveCreatorId, next);
      return next;
    });
    if (names.length > 0) {
      setUploadError(
        names.slice(0, 3).join(', ') +
          (names.length > 3 ? ' and more' : '') +
          ' shown for this session only (too large to keep saved).'
      );
    }
  };

  const handleRemoveItem = (item: ContentItem) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== item.id);
      saveContent(effectiveCreatorId, next);
      return next;
    });
  };

  /* ---------- Ideas / info / space ---------- */

  const handleAddIdea = (idea: Omit<StreamIdea, 'id'>): boolean => {
    const next = [...ideas, { ...idea, id: newId() }];
    if (!saveIdeas(effectiveCreatorId, next)) return false;
    setIdeas(next);
    return true;
  };

  const handleRemoveIdea = (id: string) => {
    const next = ideas.filter((i) => i.id !== id);
    saveIdeas(effectiveCreatorId, next);
    setIdeas(next);
  };

  const handleSaveInfo = (next: StreamingInfo): boolean => {
    if (!saveInfo(effectiveCreatorId, next)) return false;
    setInfo(next);
    return true;
  };

  const handleSaveSpace = (next: SpaceChecklist): boolean => {
    if (!saveSpace(effectiveCreatorId, next)) return false;
    setSpace(next);
    return true;
  };

  const openBooking = () => {
    setEditTarget(null);
    setBookError(null);
    setBookingSheet(true);
  };

  const openReschedule = (booking: StreamBooking) => {
    setEditTarget(booking);
    setBookError(null);
    setBookingSheet(true);
  };

  const closeFolders = () => {
    setFolderPlatform(null);
    setFolderKey(null);
    setPanel(null);
  };

  const upcoming = useMemo(() => bookings.slice().sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)), [bookings]);
  const spaceReady = [space.roomSetup, space.lightingCamera, space.toyConnected, space.internetAudio].filter(Boolean).length;

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-white/10 bg-[#0A0A0A]">
        <Loader2 size={22} className="animate-spin text-[#888888]" />
      </div>
    );
  }

  const viewingLabel = isSandbox ? 'Sandbox preview' : displayName || 'Your hub';

  return (
    <div className="mx-auto max-w-xl space-y-8">
      {/* Header card */}
      <section className="rounded-3xl border border-white/10 bg-[#0A0A0A] p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF1493]/15 text-[#FF1493]">
            <Video size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] font-bold leading-tight text-white">Live Streaming Hub</h1>
            <p className="mt-1 truncate text-sm text-[#888888]">Viewing as {viewingLabel}</p>
          </div>
        </div>
        <p className="mt-4 text-base leading-relaxed text-[#888888]">
          Book your streams, keep your content folders tidy, and get show-ready — everything here stays
          on your device.
        </p>
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-[#111111] px-5 py-4">
          <span className="text-sm text-[#888888]">Upcoming streams</span>
          <span className="text-lg font-bold text-white">{upcoming.length}</span>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl border border-white/10 bg-[#111111] px-5 py-4">
          <span className="text-sm text-[#888888]">Space checks done</span>
          <span className="text-lg font-bold text-white">{spaceReady} / 4</span>
        </div>
      </section>

      {/* Feature cards */}
      <section className="grid grid-cols-2 gap-3">
        {STREAM_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              onClick={() => setPanel(card.key)}
              className="flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-white/10 bg-[#0A0A0A] p-5 text-left transition-colors hover:border-[#FF1493]/50"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF1493]/15 text-[#FF1493]">
                <Icon size={20} />
              </span>
              <span>
                <span className="block text-base font-bold text-white">{card.title}</span>
                <span className="mt-1 block text-xs leading-snug text-[#888888]">{card.hint}</span>
              </span>
            </button>
          );
        })}
      </section>

      {/* Booking */}
      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-white">Your Streams</h2>
          <button
            onClick={openBooking}
            className="flex min-h-[52px] items-center gap-2 rounded-xl bg-[#FF1493] px-5 text-base font-semibold text-white transition-opacity hover:opacity-90"
          >
            <CalendarPlus size={18} />
            Book a Stream
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {upcoming.length === 0 ? (
            <div className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 bg-[#0A0A0A] p-8 text-center">
              <CalendarPlus size={24} className="text-[#FF1493]" />
              <p className="text-sm leading-relaxed text-[#888888]">No streams booked yet — tap Book a Stream to schedule your first show.</p>
            </div>
          ) : (
            upcoming.map((booking) => (
              <div key={booking.id} className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {booking.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded-full border border-[#FF1493]/30 bg-[#FF1493]/10 px-3 py-1 text-[11px] font-semibold text-[#FF1493]"
                    >
                      {platform}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-base font-semibold text-white">
                  {booking.weekday} · {fmtDate(booking.date)}
                </p>
                <p className="mt-0.5 text-sm text-[#888888]">{fmtWindow(booking.start, booking.end)}</p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => openReschedule(booking)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#111111] px-4 text-sm font-semibold text-[#888888] transition-colors hover:border-[#FF1493]/50 hover:text-white"
                  >
                    <PencilLine size={14} />
                    Reschedule Stream
                  </button>
                  <button
                    onClick={() => setCancelTarget(booking)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 text-sm font-semibold text-red-300 transition-colors hover:border-red-400/60"
                  >
                    <Trash2 size={14} />
                    Cancel Stream
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Cancel confirmation */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setCancelTarget(null)} aria-hidden="true" />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Cancel stream"
            className="relative w-full rounded-t-3xl border border-white/10 bg-[#0A0A0A] p-6 pb-10 shadow-2xl sm:max-w-sm sm:rounded-3xl sm:pb-6"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-bold text-white">Cancel Stream?</h3>
              <button
                onClick={() => setCancelTarget(null)}
                aria-label="Close"
                className="shrink-0 rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <p className="mt-3 text-base leading-relaxed text-[#888888]">
              Are you sure you want to cancel this stream? {cancelTarget.weekday}, {fmtDate(cancelTarget.date)} at {fmtTime12(cancelTarget.start)} will be removed.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                onClick={() => setCancelTarget(null)}
                className="min-h-[52px] rounded-xl border border-white/10 bg-[#111111] px-4 text-sm font-semibold text-[#888888] transition-colors hover:text-white"
              >
                Keep Stream
              </button>
              <button
                onClick={handleCancelBooking}
                className="min-h-[52px] rounded-xl bg-[#FF1493] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Yes, Cancel It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking sheet */}
      {bookingSheet && (
        <BookingSheet
          platforms={platforms}
          existing={editTarget}
          saving={saving}
          error={bookError}
          onClose={() => {
            setBookingSheet(false);
            setEditTarget(null);
          }}
          onConfirm={handleConfirmBooking}
        />
      )}

      {/* Panel overlays */}
      {panel === 'folders' && (
        <Overlay
          title={folderKey ? 'Content Folder' : 'Content Folder'}
          onClose={closeFolders}
          onBack={(folderPlatform || folderKey) ? () => {
            if (folderKey) setFolderKey(null);
            else setFolderPlatform(null);
          } : undefined}
        >
          <FolderView
            platform={folderPlatform}
            folder={folderKey}
            items={items}
            uploading={uploading}
            uploadError={uploadError}
            onOpenPlatform={(p) => setFolderPlatform(p)}
            onOpenFolder={(f) => setFolderKey(f)}
            onBack={() => {
              if (folderKey) setFolderKey(null);
              else setFolderPlatform(null);
            }}
            onUpload={handleUpload}
            onRemove={handleRemoveItem}
          />
        </Overlay>
      )}

      {panel === 'ideas' && (
        <IdeasDrawer
          open
          ideas={ideas}
          onClose={() => setPanel(null)}
          onAdd={handleAddIdea}
          onRemove={handleRemoveIdea}
        />
      )}

      {panel === 'info' && (
        <InfoDrawer open info={info} onClose={() => setPanel(null)} onSave={handleSaveInfo} />
      )}

      {panel === 'space' && (
        <SpaceDrawer open space={space} onClose={() => setPanel(null)} onSave={handleSaveSpace} />
      )}
    </div>
  );
}

/* ---------- Full-screen panel overlay for the folder browser ---------- */

function Overlay({
  title,
  onClose,
  onBack,
  children,
}: {
  title: string;
  onClose: () => void;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0A0A0A] p-6 pb-10 shadow-2xl sm:max-w-xl sm:rounded-3xl sm:pb-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-xl p-2.5 text-[#888888] transition-colors hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mt-5">{children}</div>
        {onBack && (
          <button
            onClick={onBack}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#111111] px-6 text-sm font-semibold text-[#888888] transition-colors hover:text-white"
          >
            <BadgeCheck size={0} className="hidden" />
            Back
          </button>
        )}
      </div>
    </div>
  );
}
