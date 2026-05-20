import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getVideo, trackEvent, VideoRecord } from '../lib/api';

export default function WatchPage() {
  const { slug } = useParams<{ slug: string }>();
  const [video, setVideo] = useState<VideoRecord | null>(null);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchedRef = useRef(0);

  useEffect(() => {
    if (!slug) return;
    getVideo(slug)
      .then(v => {
        setVideo(v);
        trackEvent(slug, 'view');
      })
      .catch(() => setError('Video not found.'));
  }, [slug]);

  // Heartbeat: track watch time every 10s
  useEffect(() => {
    if (!slug || !video) return;
    const vid = videoRef.current;
    if (!vid) return;

    const handlePlay = () => {
      heartbeatRef.current = setInterval(() => {
        watchedRef.current += 10;
        trackEvent(slug, 'heartbeat', 10);
      }, 10000);
    };

    const handlePause = () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };

    vid.addEventListener('play', handlePlay);
    vid.addEventListener('pause', handlePause);
    vid.addEventListener('ended', handlePause);

    return () => {
      vid.removeEventListener('play', handlePlay);
      vid.removeEventListener('pause', handlePause);
      vid.removeEventListener('ended', handlePause);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [slug, video]);

  if (error) {
    return (
      <div className="min-h-screen bg-bcb-cream flex items-center justify-center">
        <p className="font-dm text-bcb-gray">{error}</p>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-bcb-cream flex items-center justify-center">
        <p className="font-dm text-bcb-gray text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bcb-dark flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-gray-800">
        <div className="font-anton text-xl text-white tracking-wide">
          BCB <span className="text-bcb-red">Outreach</span>
        </div>
        <a
          href="https://cal.com/bettercallbot"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => slug && trackEvent(slug, 'click')}
          className="text-xs font-dm font-medium bg-bcb-red text-white px-4 py-2 hover:opacity-90 transition-opacity"
        >
          Book a free audit
        </a>
      </header>

      {/* Video */}
      <div className="flex-1 flex flex-col items-center px-4 py-10 max-w-4xl mx-auto w-full">
        <div className="w-full bg-black rounded-sm overflow-hidden mb-6">
          <video
            ref={videoRef}
            src={video.video_url}
            controls
            poster={video.thumb_url}
            className="w-full"
            style={{ maxHeight: '60vh' }}
          />
        </div>

        <div className="w-full text-left">
          <h1 className="font-anton text-3xl text-white mb-2 tracking-wide">{video.title}</h1>
          {video.description && (
            <p className="font-dm text-gray-400 mb-6 text-sm leading-relaxed">{video.description}</p>
          )}

          <a
            href="https://cal.com/bettercallbot"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => slug && trackEvent(slug, 'click')}
            className="inline-block bg-bcb-lime text-bcb-dark font-dm font-semibold px-8 py-3.5 text-base hover:opacity-90 transition-opacity"
          >
            {video.cta_label}
          </a>

          <p className="font-dm text-gray-600 text-xs mt-3">
            Sent by {video.sender} · Better Call Bot
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800 px-6 py-4 text-center">
        <a href="https://bettercallbot.com" className="font-dm text-xs text-gray-600 hover:text-gray-400 transition-colors">
          bettercallbot.com
        </a>
      </footer>
    </div>
  );
}
