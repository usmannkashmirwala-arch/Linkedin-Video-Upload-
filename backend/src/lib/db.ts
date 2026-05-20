import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'videos.db');

let db: Database.Database;

export function initDb(): void {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      slug                  TEXT UNIQUE NOT NULL,
      title                 TEXT NOT NULL,
      description           TEXT,
      sender                TEXT DEFAULT 'Usman @ BCB',
      cta_label             TEXT DEFAULT 'Watch now →',
      video_key             TEXT NOT NULL,
      thumb_key             TEXT NOT NULL,
      video_url             TEXT NOT NULL,
      thumb_url             TEXT NOT NULL,
      views                 INTEGER DEFAULT 0,
      clicks                INTEGER DEFAULT 0,
      total_watch_seconds   INTEGER DEFAULT 0,
      created_at            TEXT DEFAULT (datetime('now'))
    );
  `);

  console.log('DB initialised at', DB_PATH);
}

export function getDb(): Database.Database {
  if (!db) throw new Error('DB not initialised — call initDb() first');
  return db;
}

export interface VideoRecord {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  sender: string;
  cta_label: string;
  video_key: string;
  thumb_key: string;
  video_url: string;
  thumb_url: string;
  views: number;
  clicks: number;
  total_watch_seconds: number;
  created_at: string;
}

export function insertVideo(
  data: Omit<VideoRecord, 'id' | 'views' | 'clicks' | 'total_watch_seconds' | 'created_at'>
): VideoRecord {
  const stmt = getDb().prepare(`
    INSERT INTO videos (slug, title, description, sender, cta_label, video_key, thumb_key, video_url, thumb_url)
    VALUES (@slug, @title, @description, @sender, @cta_label, @video_key, @thumb_key, @video_url, @thumb_url)
  `);
  stmt.run(data);
  return getVideoBySlug(data.slug)!;
}

export function getVideoBySlug(slug: string): VideoRecord | undefined {
  return getDb().prepare('SELECT * FROM videos WHERE slug = ?').get(slug) as VideoRecord | undefined;
}

export function incrementViews(slug: string): void {
  getDb().prepare('UPDATE videos SET views = views + 1 WHERE slug = ?').run(slug);
}

export function incrementClicks(slug: string): void {
  getDb().prepare('UPDATE videos SET clicks = clicks + 1 WHERE slug = ?').run(slug);
}

export function addWatchSeconds(slug: string, seconds: number): void {
  getDb().prepare('UPDATE videos SET total_watch_seconds = total_watch_seconds + ? WHERE slug = ?').run(seconds, slug);
}
