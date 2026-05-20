# BCB Video Outreach Tool — Claude Code Spec

## What You're Building

A full-stack web app that lets Usman (founder of Better Call Bot) upload outreach videos,
generate a shareable link, and have that link render a proper LinkedIn thumbnail card when
pasted into LinkedIn messages or posts.

Think Loom, but lightweight and BCB-branded.

Live URL (once deployed): https://outreach.bettercallbot.com  
Repo: https://github.com/usmanahmad/bcb-video-outreach (create if doesn't exist)

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite | Fast, no SSR complexity needed |
| Styling | Tailwind CSS v3 | Utility-first, easy to maintain |
| Backend | Node.js + Express | Simple REST API |
| File storage | Cloudflare R2 (or local disk for dev) | S3-compatible, cheap |
| Database | SQLite via better-sqlite3 | Zero-config, single file, perfect for this scale |
| Hosting | Railway (frontend + backend together) | Usman already uses Railway for n8n |
| Video serving | Cloudflare R2 + signed URLs | CDN-backed, fast |

---

## Brand & Design System

Match BCB's existing brand exactly:

```
Colors:
  --bcb-red:   #E8251A   (primary CTA, accents)
  --bcb-cream: #F5F0E8   (page background)
  --bcb-dark:  #0D0D0D   (primary text, header bg)
  --bcb-lime:  #C8F135   (secondary CTA, success states)
  --bcb-gray:  #6B6B6B   (muted text)
  --bcb-border: #E0DAD0  (borders on cream bg)

Typography:
  Display/headings: Anton (Google Fonts) — bold, compressed
  Body/UI: DM Sans (Google Fonts) — clean, readable
  Monospace (links, code): DM Mono

Logo text: "Better Call Bot" in Anton, "BCB" as shortform
Tagline: "It's Time To Innovate & Automate"

Aesthetic: Brutalist editorial — high contrast, bold type, functional layout.
No rounded-everything. No purple gradients. No generic SaaS look.
```

---

## Project File Structure

```
bcb-video-outreach/
├── CLAUDE.md                    ← you are here
├── package.json                 ← root (workspaces: frontend + backend)
├── .env.example                 ← copy to .env and fill in
├── .gitignore
│
├── frontend/
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx              ← router setup
│   │   ├── components/
│   │   │   ├── UploadZone.tsx   ← drag/drop video upload
│   │   │   ├── VideoPreview.tsx ← inline playback + scrub
│   │   │   ├── MetaForm.tsx     ← title, description, CTA fields
│   │   │   ├── LinkBox.tsx      ← generated link + copy button
│   │   │   ├── LinkedInCard.tsx ← OG preview card (exact LinkedIn look)
│   │   │   └── StatsBar.tsx     ← view/click/watch-time counters
│   │   ├── pages/
│   │   │   ├── Upload.tsx       ← main upload flow (/)
│   │   │   └── Watch.tsx        ← video watch page (/v/:slug)
│   │   ├── lib/
│   │   │   ├── api.ts           ← fetch wrappers for backend
│   │   │   └── thumbnail.ts     ← canvas frame capture util
│   │   └── hooks/
│   │       └── useUpload.ts     ← upload state machine hook
│   └── public/
│       └── bcb-logo.svg
│
├── backend/
│   ├── server.ts                ← Express entry point
│   ├── routes/
│   │   ├── upload.ts            ← POST /api/upload
│   │   ├── video.ts             ← GET /api/video/:slug
│   │   └── track.ts             ← POST /api/track (view/click events)
│   ├── lib/
│   │   ├── storage.ts           ← R2 / local disk adapter
│   │   ├── db.ts                ← SQLite setup + queries
│   │   └── slug.ts              ← slug generator
│   └── middleware/
│       └── upload.ts            ← multer config (50MB limit, video/* only)
```

---

## Pages

| Route | Component | Description |
|---|---|---|
| `/` | `Upload.tsx` | Upload flow — drag/drop → metadata form → generate link |
| `/v/:slug` | `Watch.tsx` | Public watch page — serves the video with BCB branding |
| `/v/:slug/og` | (backend) | Returns OG meta tags for LinkedIn scraper |

---

## Feature Spec: Upload Flow (`/`)

### Step 1 — Upload Zone
- Full-width drag-and-drop area
- Accepts: `video/mp4`, `video/quicktime`, `video/webm`
- Max size: 500MB (show error if exceeded)
- On file select: show inline `<video>` preview with play/pause
- Show filename and filesize below
- "Change video" button to reset

### Step 2 — Metadata Form (shown after video loads)
Fields:
- **Video title** — max 90 chars, pre-filled from filename
- **Description** — max 160 chars, multiline textarea
- **Sender name** — defaults to "Usman @ BCB"
- **CTA label** — defaults to "Watch now →"

### Step 3 — Generate Link
- Button: "Generate shareable link"
- On click:
  1. POST video file to `/api/upload` (multipart)
  2. Backend stores video, creates DB record, returns `{ slug, url }`
  3. Show generated link in a monospaced box
  4. Show LinkedIn OG card preview (see below)
  5. Copy-to-clipboard button

### Upload progress
- Show progress bar during upload (use `XMLHttpRequest` onprogress, not fetch)
- Show percentage + "Uploading… 47%"
- Disable generate button during upload

---

## Feature Spec: Watch Page (`/v/:slug`)

This is the public page anyone sees when they click the link.

Layout:
```
[BCB header bar — dark background, logo left, "Book a call" CTA right]
[Video player — full width, max 900px, black bg]
[Title below video — Anton font, large]
[Description text — DM Sans, muted]
[CTA button — BCB red, "Book a free audit" → links to cal.com/bettercallbot]
[Footer — minimal, bettercallbot.com]
```

The page HEAD must include Open Graph tags so LinkedIn generates a thumbnail:
```html
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{description}" />
<meta property="og:image" content="{thumbnail_url}" />
<meta property="og:image:width" content="1280" />
<meta property="og:image:height" content="720" />
<meta property="og:type" content="video.other" />
<meta property="og:video" content="{video_url}" />
<meta property="og:url" content="https://outreach.bettercallbot.com/v/{slug}" />
<meta name="twitter:card" content="summary_large_image" />
```

**Important**: These OG tags must be server-rendered (not React). The backend
route `GET /v/:slug` must return a full HTML page with correct meta tags already in
the `<head>` — LinkedIn's scraper does not execute JavaScript.

One approach: Express serves a static HTML shell with the meta tags injected,
then the React app hydrates. Or just serve a pure HTML page for `/v/:slug` from Express.

---

## Feature Spec: LinkedIn OG Card Preview (frontend)

Show a mock of exactly how LinkedIn will render the link when pasted.

```
┌─────────────────────────────────────────┐
│  [video thumbnail — 16:9, captured      │
│   from frame at 15% of video duration]  │
│                    ▶                    │
├─────────────────────────────────────────┤
│  {Title}                                │
│  {Description — truncated at 120 chars} │
│  BETTERCALLBOT.COM · VIDEO              │
└─────────────────────────────────────────┘
```

Thumbnail capture logic (in `lib/thumbnail.ts`):
```typescript
export async function captureFrame(videoEl: HTMLVideoElement, atFraction = 0.15): Promise<Blob> {
  return new Promise((resolve) => {
    videoEl.currentTime = videoEl.duration * atFraction;
    videoEl.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(videoEl, 0, 0, 1280, 720);
      canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.92);
    };
  });
}
```

The captured thumbnail blob is uploaded alongside the video and stored as `{slug}-thumb.jpg`.

---

## Backend API

### `POST /api/upload`
- Multipart form: `video` (file) + `thumbnail` (file) + `title` + `description` + `sender` + `cta`
- Stores video + thumbnail to R2 (or local `/uploads/` in dev)
- Creates DB record
- Returns:
```json
{
  "slug": "personalized-intro-for-affinity-a3b8k2",
  "url": "https://outreach.bettercallbot.com/v/personalized-intro-for-affinity-a3b8k2",
  "thumbnail_url": "https://r2.bettercallbot.com/thumbs/a3b8k2.jpg"
}
```

### `GET /api/video/:slug`
- Returns video metadata for the watch page React app
```json
{
  "title": "...",
  "description": "...",
  "video_url": "...",
  "thumbnail_url": "...",
  "cta_label": "...",
  "views": 12,
  "created_at": "..."
}
```

### `POST /api/track`
- Body: `{ slug, event: "view" | "click" | "heartbeat", seconds_watched? }`
- Increments counters in DB
- Returns `200 OK`

### `GET /v/:slug` (HTML — not JSON)
- Returns a full HTML page with correct OG meta tags in `<head>`
- Body contains a minimal loading shell; React hydrates the video player

---

## Database Schema (SQLite)

```sql
CREATE TABLE videos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  sender      TEXT DEFAULT 'Usman @ BCB',
  cta_label   TEXT DEFAULT 'Watch now →',
  video_key   TEXT NOT NULL,      -- R2 object key
  thumb_key   TEXT NOT NULL,      -- R2 thumb key
  video_url   TEXT NOT NULL,
  thumb_url   TEXT NOT NULL,
  views       INTEGER DEFAULT 0,
  clicks      INTEGER DEFAULT 0,
  total_watch_seconds INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);
```

---

## Environment Variables

Create `.env` (copy from `.env.example`):

```env
# Storage — use LOCAL for dev, R2 for production
STORAGE_ADAPTER=local          # "local" or "r2"
LOCAL_UPLOADS_DIR=./uploads    # only used when STORAGE_ADAPTER=local

# Cloudflare R2 (production)
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=bcb-outreach
R2_PUBLIC_URL=https://r2.bettercallbot.com

# App
PORT=3001
BASE_URL=http://localhost:5173   # frontend URL (for CORS in dev)
PUBLIC_BASE_URL=https://outreach.bettercallbot.com  # used in OG tags

# DB
DB_PATH=./data/videos.db
```

---

## Slug Generation (`lib/slug.ts`)

```typescript
import { customAlphabet } from 'nanoid';
const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 6);

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 50);
  return `${base}-${nanoid()}`;
}
```

---

## Storage Adapter Pattern (`lib/storage.ts`)

Abstract over local disk vs R2 so switching is seamless:

```typescript
interface StorageAdapter {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>; // returns public URL
  getUrl(key: string): string;
}

// LocalAdapter: saves to LOCAL_UPLOADS_DIR, serves via Express static
// R2Adapter: uses @aws-sdk/client-s3 with R2 endpoint
```

In dev, Express serves `/uploads` as static. In prod, R2 serves from CDN.

---

## Running the Project

```bash
# Install all deps (root installs both frontend + backend)
npm install

# Dev (runs both frontend + backend concurrently)
npm run dev

# Frontend only
npm run dev:frontend   # → http://localhost:5173

# Backend only  
npm run dev:backend    # → http://localhost:3001

# Build for production
npm run build

# Start production server
npm start
```

Root `package.json` uses `concurrently` to run both in one terminal.

---

## What to Build First (Suggested Order)

Claude Code: tackle these in order. Each step is independently testable.

1. **Scaffold** — `npm create vite@latest frontend -- --template react-ts`, init Express backend, set up workspace `package.json` with `concurrently`
2. **DB + schema** — `better-sqlite3`, run migration, verify with `.tables`
3. **Storage adapter** — local disk version first, just get files saving to `/uploads`
4. **Upload API** — `POST /api/upload` with multer, slug gen, DB insert, return JSON
5. **Frontend upload flow** — UploadZone → MetaForm → XHR upload with progress bar → show generated link
6. **Thumbnail capture** — `lib/thumbnail.ts`, attach blob to upload FormData
7. **Watch page (HTML)** — Express route that injects OG tags, serves HTML shell
8. **Watch page (React)** — `Watch.tsx` fetches `/api/video/:slug`, renders player + CTA
9. **LinkedIn card preview** — `LinkedInCard.tsx` using the captured thumbnail
10. **Tracking** — `POST /api/track`, heartbeat every 10s on Watch page
11. **Stats bar** — Poll `/api/video/:slug` for live view/click counts
12. **R2 adapter** — swap local for R2, test with real credentials
13. **Railway deploy** — `Procfile` or `railway.toml`, set env vars in Railway dashboard

---

## What NEVER to Change

- BCB brand colors (no substitutions — match hex values exactly)
- The OG tag structure on the watch page (LinkedIn is picky)
- The `/v/:slug` URL pattern (links already sent won't break)
- CTA link: `https://cal.com/bettercallbot` (book a call destination)

---

## Notes for Claude Code

- Always use TypeScript. No `any` types unless absolutely necessary.
- Tailwind only — no inline styles except for dynamic values (e.g. progress bar width).
- The watch page OG tags MUST be in server-rendered HTML. Do not put them in React's `<Helmet>` or similar — LinkedIn's bot doesn't run JS.
- When in doubt about design decisions, refer to the BCB color palette and Anton/DM Sans typography above. The site should look like it belongs next to bettercallbot.com.
- File uploads use `XMLHttpRequest` (not fetch) so we get upload progress events.
- Run `npm run dev` and verify the full flow works locally before moving to the next step.
