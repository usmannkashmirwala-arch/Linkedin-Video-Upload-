export const API_BASE = '';

export interface UploadResponse {
  slug: string;
  url: string;
  video_url: string;
  thumbnail_url: string;
}

export interface VideoRecord {
  slug: string;
  title: string;
  description: string | null;
  sender: string;
  cta_label: string;
  video_url: string;
  thumb_url: string;
  views: number;
  clicks: number;
  total_watch_seconds: number;
  created_at: string;
}

export async function getVideo(slug: string): Promise<VideoRecord> {
  const res = await fetch(`${API_BASE}/api/video/${slug}`);
  if (!res.ok) throw new Error('Video not found');
  return res.json() as Promise<VideoRecord>;
}

export async function trackEvent(
  slug: string,
  event: 'view' | 'click' | 'heartbeat',
  seconds_watched?: number
): Promise<void> {
  await fetch(`${API_BASE}/api/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug, event, seconds_watched }),
  });
}
