import { loadPlatformConfig, FIXED_PLATFORMS, type PlatformConfig } from '@/lib/statistics';

/* ---------- Storage keys (per active creator) ---------- */

function storageKey(creatorId: string, name: string): string {
  return 'minicookies_streaming_' + creatorId + '_' + name;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Bookings ---------- */

export interface StreamBooking {
  id: string;
  platforms: string[];
  weekday: string;
  date: string;
  start: string;
  end: string;
  created_at: string;
  updated_at: string;
}

export function loadBookings(creatorId: string): StreamBooking[] {
  return readJSON<StreamBooking[]>(storageKey(creatorId, 'bookings'), []);
}

export function saveBookings(creatorId: string, bookings: StreamBooking[]): boolean {
  return writeJSON(storageKey(creatorId, 'bookings'), bookings);
}

/* ---------- Content folders ---------- */

export const STREAM_FOLDERS = [
  'sfw_photos',
  'nsfw_photos',
  'sfw_videos',
  'nsfw_videos',
  'club_content',
] as const;
export type StreamFolderKey = (typeof STREAM_FOLDERS)[number];

export const FOLDER_TITLE: Record<StreamFolderKey, string> = {
  sfw_photos: 'SFW Photos',
  nsfw_photos: 'NSFW Photos',
  sfw_videos: 'SFW Videos',
  nsfw_videos: 'NSFW Videos',
  club_content: 'My Club / Subscription Content',
};

export interface ContentItem {
  id: string;
  platform: string;
  folder: StreamFolderKey;
  kind: 'photo' | 'video';
  name: string;
  size: number;
  src: string;
  persisted: boolean;
  created_at: string;
}

export function loadContent(creatorId: string): ContentItem[] {
  return readJSON<ContentItem[]>(storageKey(creatorId, 'content'), []);
}

export function saveContent(creatorId: string, items: ContentItem[]): boolean {
  return writeJSON(storageKey(creatorId, 'content'), items.filter((i) => i.persisted));
}

/* Files above this size are kept as session-only previews (object URLs) so
   browser storage never overflows. Small files persist as data URLs. */
export const MAX_PERSIST_BYTES = 2.5 * 1024 * 1024;

export interface ReadMediaResult {
  kind: 'photo' | 'video';
  name: string;
  size: number;
  src: string;
  persisted: boolean;
}

export function readMediaFile(file: File): Promise<ReadMediaResult> {
  const kind: 'photo' | 'video' = file.type.startsWith('video') ? 'video' : 'photo';
  return new Promise((resolve) => {
    if (file.size > MAX_PERSIST_BYTES) {
      resolve({ kind, name: file.name, size: file.size, src: URL.createObjectURL(file), persisted: false });
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ kind, name: file.name, size: file.size, src: String(reader.result ?? ''), persisted: true });
    reader.onerror = () =>
      resolve({ kind, name: file.name, size: file.size, src: URL.createObjectURL(file), persisted: false });
    reader.readAsDataURL(file);
  });
}

/* ---------- Coaching copy per sub-folder ---------- */

export interface FolderGuide {
  short: string;
  checklist: string[];
  detailed: string[];
}

export const FOLDER_GUIDE: Record<StreamFolderKey, FolderGuide> = {
  sfw_photos: {
    short: 'Clean, cute, fully-clothed photos used for your profile pictures, socials, and teaser posts.',
    checklist: [
      'Soft, even lighting — face a window or ring light',
      'Smile or playful expression, eyes to camera',
      'Tidy background with nothing distracting behind you',
      'Chest-up and half-body framing, both work great',
      'Sharp and in focus — avoid blurry photos',
    ],
    detailed: [
      'Why we ask for these: SFW photos are the first thing a visitor sees on your profile, socials, and preview tiles. They set the tone of your brand before anything else is shown.',
      'How it converts: Profiles with warm, well-lit SFW photos get followed and revisited far more often. Fans who feel they "know" you stay longer and come back session after session.',
      'Why fans pay for it: A polished free teaser builds trust. Once fans trust the quality of your free content, they are far more willing to unlock and tip for the premium sets.',
    ],
  },
  nsfw_photos: {
    short: 'Premium photo sets that stay behind the paywall — teasing, flattering, and high quality.',
    checklist: [
      'Flattering angles — experiment and keep the best',
      'Consistent lighting so a set of 10+ feels cohesive',
      'Variety: close-ups, full-body, and different outfits',
      'Check framing — everything you want shown is in shot',
      'Quality over quantity: 10 great shots beat 30 average ones',
    ],
    detailed: [
      'Why we ask for these: NSFW photo sets are your premium catalogue. They are sold as unlocked sets, tips incentives, and bundle deals, so variety inside each set directly raises its value.',
      'How it converts: Sets with clear variety (outfits, angles, moods) sell repeatedly instead of once. Regular drops keep your page in fans\' feeds and drive renewals.',
      'Why fans buy it: Fans pay for exclusivity and personality — a set that feels personal and made just for them outperforms generic content every time.',
    ],
  },
  sfw_videos: {
    short: 'Short safe-for-work clips for teasers, trailers, and social promotion of your streams.',
    checklist: [
      'Horizontal or vertical consistently — match your platform',
      'Keep clips 15–60 seconds for teasers',
      'Good audio if you speak — avoid background noise',
      'Start with a hook in the first 3 seconds',
      'Steady shot — prop the phone or use a tripod',
    ],
    detailed: [
      'Why we ask for these: SFW video teasers are what our team uses to promote your stream slots and socials. They are your "movie trailer" — they sell the next live show.',
      'How it converts: Short clips get watched to the end, which platforms reward with more reach. More reach means more first-time viewers landing on your stream.',
      'Why fans pay for it: A teaser that ends with anticipation ("see the rest live") converts viewers into scheduled, returning stream attendees — and tippers.',
    ],
  },
  nsfw_videos: {
    short: 'Premium video clips for paid unlocks and tip-goal rewards. Quality and energy matter most.',
    checklist: [
      'Film in good light — video needs more light than photos',
      'Keep clips focused: one theme or scenario per clip',
      'Check the full clip before uploading — sound, framing, focus',
      'Charge your phone and clear storage before filming',
      'Longer is not better — tight, well-paced clips sell best',
    ],
    detailed: [
      'Why we ask for these: Premium clips are your highest-value content. Each one should have a clear theme so it can be titled, priced, and promoted properly.',
      'How it converts: Clips with a clear premise sell on the title alone. Fans browsing your vault decide in seconds — a focused clip with a strong cover frame wins that click.',
      'Why fans buy it: Fans buy the fantasy and the person in it. Energy and confidence on camera matter more than production value — be yourself and it shows.',
    ],
  },
  club_content: {
    short: 'Exclusive content for your club/subscription page — the ongoing value that keeps subscribers paying monthly.',
    checklist: [
      'Post consistently — subscribers renew for reliability',
      'Mix media: photos, clips, and personal updates',
      'Behind-the-scenes and "a day with me" content performs well',
      'Reply to comments to build the community feel',
      'Save your best exclusives for this folder only',
    ],
    detailed: [
      'Why we ask for these: Subscription pages live and die by renewals. This folder holds the exclusive drops that give subscribers a reason to stay beyond month one.',
      'How it converts: A predictable drop rhythm (for example two exclusives a week) is the single biggest driver of subscription renewals. Consistency beats intensity.',
      'Why fans pay for it: Subscribers are buying a relationship, not just media. Personal notes, polls, and first-look access make them feel like members of your club — and they pay for that feeling every month.',
    ],
  },
};

/* ---------- Stream ideas ---------- */

export interface StreamIdea {
  id: string;
  title: string;
  theme: string;
  goal: string;
  tipMenu: string;
  toyPrompt: string;
}

export const SAMPLE_IDEAS: StreamIdea[] = [
  {
    id: 'sample-idea-1',
    title: 'Cozy Movie Night',
    theme: 'Oversized hoodie, blanket fort, fairy lights — relaxed chatting vibe.',
    goal: 'Room goal: 5,000 tokens to "pick the movie" and unlock a bonus outfit change.',
    tipMenu: '5 tokens — wave · 25 — compliment · 99 — choose the snack · 222 — pick the movie.',
    toyPrompt: 'Lovense levels climb with tips during the movie — announce every 1,000 tokens.',
  },
  {
    id: 'sample-idea-2',
    title: 'Getting Ready With Me',
    theme: 'Start fresh-faced, do hair and makeup live while chatting with regulars.',
    goal: 'Room goal: 3,000 tokens to reveal the finished look plus outfit reveal.',
    tipMenu: '11 — lipstick shade pick · 55 — hairstyle vote · 155 — outfit pick from two.',
    toyPrompt: 'Toy reactions when the look is revealed — keep it a surprise until the goal hits.',
  },
  {
    id: 'sample-idea-3',
    title: 'Game Night Show',
    theme: 'Play a casual game (truth or dare cards, wheel spins) driven by chat.',
    goal: 'Room goal: 8,000 tokens for the "grand finale" spin on the prize wheel.',
    tipMenu: '33 — spin a mini wheel · 77 — truth or dare · 177 — dare of your choice.',
    toyPrompt: 'Every wheel segment includes a toy intensity level — read it out loud before spinning.',
  },
  {
    id: 'sample-idea-4',
    title: 'Late Night Chill & Confessions',
    theme: 'Dim lights, quiet music, honest late-night conversation with your top tippers.',
    goal: 'Room goal: 4,000 tokens to unlock "two truths and a dare" round.',
    tipMenu: '22 — ask me anything · 66 — confession time · 166 — dare me live.',
    toyPrompt: 'Slow, teasing toy patterns for calm tipper-heavy nights — pace over spikes.',
  },
  {
    id: 'sample-idea-5',
    title: 'Theme Costume Stream',
    theme: 'Pick a costume (nurse, secretary, cosplay character) and stay in character.',
    goal: 'Room goal: 6,000 tokens for the costume "malfunction" finale.',
    tipMenu: '44 — make her stay in character · 88 — wardrobe choice · 188 — character breaks rule.',
    toyPrompt: 'Toy surprises hidden at random token amounts — keep the room guessing.',
  },
];

export function loadIdeas(creatorId: string): StreamIdea[] {
  const key = storageKey(creatorId, 'ideas');
  try {
    if (!window.localStorage.getItem(key)) {
      writeJSON(key, SAMPLE_IDEAS);
      return SAMPLE_IDEAS;
    }
  } catch {
    return SAMPLE_IDEAS;
  }
  return readJSON<StreamIdea[]>(key, SAMPLE_IDEAS);
}

export function saveIdeas(creatorId: string, ideas: StreamIdea[]): boolean {
  return writeJSON(storageKey(creatorId, 'ideas'), ideas);
}

/* ---------- My Info ---------- */

export interface StreamingInfo {
  stageName: string;
  timezone: string;
  languages: string;
  vibeTags: string;
  contactPref: string;
}

export const EMPTY_INFO: StreamingInfo = {
  stageName: '',
  timezone: '',
  languages: '',
  vibeTags: '',
  contactPref: '',
};

export const CONTACT_PREF_OPTIONS = ['WhatsApp', 'Telegram', 'Email', 'Phone Call'];

export function loadInfo(creatorId: string): StreamingInfo {
  return { ...EMPTY_INFO, ...readJSON<Partial<StreamingInfo>>(storageKey(creatorId, 'info'), {}) };
}

export function saveInfo(creatorId: string, info: StreamingInfo): boolean {
  return writeJSON(storageKey(creatorId, 'info'), info);
}

/* ---------- My Space ---------- */

export interface SpaceChecklist {
  roomSetup: boolean;
  lightingCamera: boolean;
  toyConnected: boolean;
  internetAudio: boolean;
  roomNotes: string;
}

export const EMPTY_SPACE: SpaceChecklist = {
  roomSetup: false,
  lightingCamera: false,
  toyConnected: false,
  internetAudio: false,
  roomNotes: '',
};

export function loadSpace(creatorId: string): SpaceChecklist {
  return { ...EMPTY_SPACE, ...readJSON<Partial<SpaceChecklist>>(storageKey(creatorId, 'space'), {}) };
}

export function saveSpace(creatorId: string, space: SpaceChecklist): boolean {
  return writeJSON(storageKey(creatorId, 'space'), space);
}

/* ---------- Platforms & date helpers ---------- */

export async function loadStreamingPlatforms(): Promise<string[]> {
  const config: PlatformConfig = await loadPlatformConfig();
  const [opt1, opt2] = config.streaming;
  const custom = [opt1.label, opt2.label]
    .map((l) => l.trim())
    .filter((l) => l !== '' && !/^Optional d$/.test(l));
  return [...FIXED_PLATFORMS.streaming, ...custom];
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function isoFromDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

export function weekdayFromDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return WEEKDAYS[0];
  return WEEKDAYS[(new Date(y, m - 1, d).getDay() + 6) % 7];
}

export function nextDateForWeekday(weekday: string): string {
  const target = WEEKDAYS.indexOf(weekday);
  const next = new Date();
  const current = (next.getDay() + 6) % 7;
  let diff = target - current;
  if (diff <= 0) diff += 7;
  next.setDate(next.getDate() + diff);
  return isoFromDate(next);
}

export function fmtTime12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const hour = h || 0;
  const suffix = hour < 12 ? 'AM' : 'PM';
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return display + ':' + String(m || 0).padStart(2, '0') + ' ' + suffix;
}

export function fmtDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function fmtBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
