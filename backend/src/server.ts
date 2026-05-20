import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { uploadRouter } from './routes/upload';
import { videoRouter } from './routes/video';
import { trackRouter } from './routes/track';
import { initDb, getVideoBySlug, VideoRecord } from './lib/db';

const app = express();
const PORT = process.env.PORT || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';
const PUBLIC_BASE_URL =
  process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`;
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');

app.use(cors({ origin: IS_PROD ? '*' : (process.env.BASE_URL || 'http://localhost:5173') }));
app.use(express.json());

// Serve uploaded files when using local storage adapter
if (process.env.STORAGE_ADAPTER !== 'r2') {
  const uploadsDir = path.resolve(
    process.env.LOCAL_UPLOADS_DIR || path.join(process.cwd(), 'uploads')
  );
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir));
}

app.use('/api/upload', uploadRouter);
app.use('/api/video', videoRouter);
app.use('/api/track', trackRouter);

// ─── Watch page — OG tags must be server-rendered for LinkedIn ───
// LinkedIn's bot doesn't execute JS, so meta tags must be in the
// initial HTML response. We inject them into the React SPA shell,
// or serve a standalone page if the build isn't present.
app.get('/v/:slug', (req, res) => {
  const video = getVideoBySlug(req.params.slug);
  if (!video) return res.status(404).send('Video not found');

  const ogBlock = buildOgTags(video, PUBLIC_BASE_URL);
  const indexPath = path.join(FRONTEND_DIST, 'index.html');

  if (fs.existsSync(indexPath)) {
    // Inject OG tags into the built React SPA — replace the default <title>
    const html = fs.readFileSync(indexPath, 'utf-8').replace(
      /<title>[^<]*<\/title>/,
      ogBlock
    );
    return res.send(html);
  }

  // Dev fallback: standalone server-rendered page (no React needed)
  return res.send(standaloneWatchPage(video, ogBlock));
});

// Serve built React SPA for all other routes (production)
if (IS_PROD) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

initDb();
app.listen(PORT, () => {
  console.log(`BCB backend → http://localhost:${PORT}`);
});

// ─── Helpers ─────────────────────────────────────────────────────

function e(s: string | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildOgTags(v: VideoRecord, base: string): string {
  const desc = v.description || 'A personalised video from Better Call Bot';
  return [
    `<title>${e(v.title)} — Better Call Bot</title>`,
    `<meta property="og:title" content="${e(v.title)}" />`,
    `<meta property="og:description" content="${e(desc)}" />`,
    `<meta property="og:image" content="${e(v.thumb_url)}" />`,
    `<meta property="og:image:width" content="1280" />`,
    `<meta property="og:image:height" content="720" />`,
    `<meta property="og:type" content="video.other" />`,
    `<meta property="og:video" content="${e(v.video_url)}" />`,
    `<meta property="og:url" content="${base}/v/${e(v.slug)}" />`,
    `<meta property="og:site_name" content="Better Call Bot" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${e(v.title)}" />`,
    `<meta name="twitter:description" content="${e(desc)}" />`,
    `<meta name="twitter:image" content="${e(v.thumb_url)}" />`,
  ].join('\n  ');
}

function standaloneWatchPage(v: VideoRecord, ogBlock: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${ogBlock}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:wght@400;600&display=swap" rel="stylesheet" />
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#0D0D0D;color:#fff;font-family:'DM Sans',sans-serif;min-height:100vh;display:flex;flex-direction:column}
    header{display:flex;align-items:center;justify-content:space-between;padding:1rem 1.5rem;border-bottom:1px solid #222}
    .logo{font-family:'Anton',sans-serif;font-size:1.25rem;letter-spacing:.05em}
    .logo span{color:#E8251A}
    .btn-header{background:#E8251A;color:#fff;padding:.5rem 1rem;text-decoration:none;font-size:.75rem;font-weight:600}
    main{max-width:900px;margin:0 auto;padding:2.5rem 1rem;flex:1;width:100%}
    video{width:100%;background:#000;border-radius:2px;max-height:60vh}
    h1{font-family:'Anton',sans-serif;font-size:2rem;margin:1.5rem 0 .5rem;letter-spacing:.03em}
    .desc{color:#9CA3AF;font-size:.875rem;margin-bottom:1.5rem;line-height:1.6}
    .cta{display:inline-block;background:#C8F135;color:#0D0D0D;padding:.875rem 2rem;font-weight:600;text-decoration:none;font-size:1rem}
    .sender{color:#4B5563;font-size:.75rem;margin-top:.75rem}
    footer{border-top:1px solid #222;text-align:center;padding:1rem}
    footer a{color:#4B5563;text-decoration:none;font-size:.75rem}
  </style>
</head>
<body>
  <header>
    <div class="logo">BCB <span>Outreach</span></div>
    <a href="https://cal.com/bettercallbot" class="btn-header" target="_blank" rel="noopener">Book a free audit</a>
  </header>
  <main>
    <video src="${e(v.video_url)}" controls poster="${e(v.thumb_url)}"></video>
    <h1>${e(v.title)}</h1>
    ${v.description ? `<p class="desc">${e(v.description)}</p>` : ''}
    <a href="https://cal.com/bettercallbot" class="cta" target="_blank" rel="noopener">${e(v.cta_label)}</a>
    <p class="sender">Sent by ${e(v.sender)} · Better Call Bot</p>
  </main>
  <footer><a href="https://bettercallbot.com">bettercallbot.com</a></footer>
</body>
</html>`;
}
