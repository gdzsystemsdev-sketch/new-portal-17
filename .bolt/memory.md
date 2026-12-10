# Project memory

## Product intent & audience

- "Mini Cookies" Agency Admin Portal + Creator (Model) Portal — internal admin tool plus a creator-facing portal for a talent/creator agency; not public-facing.
- All 9 Admin sections complete: Dashboard, Statistics, Payouts, Schedule, Staff, Onboarding, Competitions, Library, Tasks.
- Model Portal: 9 routes; completed: `/model/onboarding`, `/model/streaming`, `/model/off-platform`, `/model/subscriptions`, `/model/settings`. Remaining placeholders: `/statistics`, `/credentials`, `/competitions`, `/library`.
- Model drawer has a "Viewing as" creator selector pill (Dashboard roster, defaults to Guest empty state) and a `Meetings` entry opening the persistent slide-over from any Model page. Drawer label for `/model/settings` is `Settings & Preferences`.
- Strictly no fabricated data — user-created records start zero/empty; derived figures come from real data, never hardcoded. Sample/coaching copy is pre-populated and editable; user data never faked.

## Brand personality & voice

- Minimalist, modern dark-mode SaaS aesthetic; crisp and understated rather than decorative.
- Wordmark "Mini Cookies." with the trailing period accented in pink.

## Visual design & UX direction

- Palette: pure black (#000000) canvas; elevated cards #0A0A0A / #111111 with thin subtle borders; deep pink (#FF1493) accent for active states, primary actions, highlights, pills, progress bars; white primary text; muted gray (#888888) secondary labels.
- **Model Portal UX standard (apply to all Model pages):** mobile-first, single-column centered layout, generous padding; body text 16–18px, headings 22–28px bold; buttons/inputs/cards ≥48–56px tall (thumb-friendly); no dense tables or tiny text. Feels like a modern mobile app on phones, scales cleanly on desktop.
- **Quick Links action-tile pattern (established, now on `/model/off-platform`, `/model/subscriptions`, `/model/settings`):** main screen = header + compact 2-column (mobile) / 3-column (desktop) grid of dark tiles with rounded colored icon badges, bold title, 1-line subtitle; each tile opens a dedicated sub-view with a prominent `← Back` header. Never put flat uncategorized lists on main screens; strictly group items by platform/category inside sub-views.
- Model Onboarding: progress card → path cards → expandable checklist with bottom-sheet forms; "Talk to My Manager" opens Meetings slide-over.
- Top header: Menu toggle + wordmark left; `Admin`/`Model` role switcher pill + Logout right; switcher navigates between `/dashboard` and model portal.
- Left slide-out drawer: same shell both modes; X close, backdrop click-to-close, smooth slide, pink active highlight.
- Admin page pattern (Admin only): pink primary + secondary config action → filter bar → KPI row → breakdown/ledger cards → detail drawer/modal.
- Modal pattern: clean dark modal, drag-and-drop multi-CSV + manual entry; per-row delete + CSV export in ledger.
- Platform rosters: Streaming = Stripchat, Chaturbate, MyFreeCams + 2 optional; Off-Platform = WhatsApp, Telegram, Snapchat + 2 optional; Subscription = OnlyFans, Fansly + 2 optional; optional names sync from Statistics config.
- `/model/subscriptions` structure: 6 tiles — Subscription Vault, Scripts & PPV Flows, Custom Fan Orders, Feed & Promo Ideas, Page Notes & Rules, My Ideas. Vault nests per platform → grouped sub-folders (Wall/Teaser, PPV sets, Audio, VIPs/Whales with Photos/Videos/Custom Content/Voice Notes); no required content counts. Scripts use category filter tabs with 5–8 step shot lists; Orders has Pending/Completed tabs with 1-tap "Upload Custom" routing into VIPs/Whales Custom Content; Notes & Ideas use per-category tabs + add buttons.
- `/model/settings` structure: 5 tiles — My Profile & Bio, Payout Method & Details, Equipment/Toys & Space, Privacy & Content Boundaries, Notifications & App Preferences. Sub-views grouped: Basic Identity + Manager Contact Preference (WhatsApp/Telegram/Email pills); payout method pills (Bank/SEPA, Crypto USDT, Revolut/Wise, Other) with dynamic fields + `Not Configured → Saved & Ready` status badge; Equipment has 3 tabs (Tech & Camera, Interactive Toys with preset devices + Ready/Needs Setup status, Streaming Space); Privacy = Geo-Blocking tags card + Hard Boundaries toggles/custom list; Notifications = 4 large toggles. Large pink save buttons with saved-confirmation feedback.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react icons, `@/` alias (per `.bolt/prompt`). React Router; `/` → `/dashboard`; role gating via route-based navigation.
- Dashboard (`Dashboard.tsx`) locked; creator roster (Sara, Amy) drives creator selectors across the app. Never modify completed pages — build new features via new files + drawer/router updates.
- **Four persistence patterns coexist:** Admin pages + Model Onboarding persist to Supabase (dedicated tables/migrations; all computed figures from DB, never hardcoded). **`/model/off-platform`, `/model/subscriptions`, and `/model/settings` are 100% local-only** — data in `localStorage` under `minicookies_offplatform_*` / `minicookies_subscriptions_*` / `minicookies_settings_*` keys (scoped per creator/preview profile), media via `URL.createObjectURL`; zero Supabase calls, network requests, or `.env` references (Supabase wiring deferred to the very end).
- `/model/settings` writes payout method summary in the exact format `ModelStatistics.tsx` reads locally, so a saved payout method surfaces there automatically; save buttons gate on required fields.
- Off-Platform Content Folder structure (exact order): L1 platform folders → L2 sub-folders: Morning/Daily/Night Selfies-Photos, Lifestyle Photos, Morning/Daily/Night Selfies-Videos, Lifestyle Videos, Voice Notes, then VIPs and Whales (each with L3: Photos, Videos, Custom Content, Voice Notes). Every folder has coaching Description bullets + expandable `Detailed Description` (sample agency copy, editable).
- Upload metadata rules (shared across local-only pages): standard folders require Description; VIPs/Whales sub-folders require BOTH Fan Name/Username AND Description (Save disabled until filled). Galleries show thumbnails with description/fan badge/date/Remove; photos/videos open full-screen dark lightbox with prev/next + thumbnail strip; voice notes use inline `<audio controls>`. Session-only object-URL edge case handled defensively.
- Agency split editable; splits applied at ingest; Payouts derives Net Payout from Statistics. Payout statuses default "Funds Processing". Admin Onboarding "Approve & Activate" adds applicant to Dashboard roster at 100%.
- Subscriptions Vault folder ordering: Group A Wall & Free/Teaser (Feed Posts, Welcome & Mass DM Teasers) → Group B PPV Sets (Soft/Lingerie, Explicit/Solo, Themed/Roleplay) → Group C Audio → Group D VIPs/Whales. Coaching copy emphasizes multi-step escalation (clothed → explicit) so chatters can sell multi-step PPV scripts.

## Open questions & assumptions

- Logout is a placeholder; no authentication — role switcher and creator preview pill are UI-only.
- Remaining 4 Model pages are placeholders; model data-visibility scope vs admin undefined.
- Payment proof verification manual; no automated payout processing; competition rewards manual.
- File storage/verification workflows undefined (onboarding ~25 MB/file uploads, library 10 MB limit, local-only pages' object URLs all TBD until backend/Supabase wiring).
- Shift status lifecycle beyond Scheduled/Completed/Missed undefined.
- Local-only pages' localStorage data is device-only and per-browser — sync/multi-device behavior unaddressed until Supabase wiring.
- Project-wide lint has pre-existing warnings in unrelated pages; only new-file issues are fixed.
- Watch: transient browser error re: missing Supabase address seen once at startup (config verified present).