import { useState, useRef } from 'react';
import { captureFrame, uploadWithProgress } from '../lib/thumbnail';
import { API_BASE, UploadResponse } from '../lib/api';

// ─── Types ───────────────────────────────────────────────────────
type Step = 'upload' | 'form' | 'done';

interface FormData {
  title: string;
  description: string;
  sender: string;
  cta_label: string;
}

export default function UploadPage() {
  const [step, setStep] = useState<Step>('upload');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoURL, setVideoURL] = useState<string>('');
  const [form, setForm] = useState<FormData>({
    title: '',
    description: '',
    sender: 'Usman @ BCB',
    cta_label: 'Watch now →',
  });
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [thumbDataURL, setThumbDataURL] = useState<string>('');
  const [dragOver, setDragOver] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ─── File handling ─────────────────────────────────────────────
  function handleFile(file: File) {
    if (!file.type.startsWith('video/')) return alert('Please select a video file.');
    if (file.size > 500 * 1024 * 1024) return alert('File must be under 500 MB.');

    if (videoURL) URL.revokeObjectURL(videoURL);
    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoURL(url);
    setForm(f => ({ ...f, title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ') }));
    setStep('form');
  }

  // ─── Upload ────────────────────────────────────────────────────
  async function handleGenerate() {
    if (!videoFile || !videoRef.current) return;
    setUploading(true);
    setProgress(0);

    try {
      // 1. Capture thumbnail
      let thumbBlob: Blob | null = null;
      try {
        thumbBlob = await captureFrame(videoRef.current);
        const reader = new FileReader();
        reader.onload = e => setThumbDataURL(e.target?.result as string);
        reader.readAsDataURL(thumbBlob);
      } catch (e) {
        console.warn('Thumbnail capture failed, proceeding without:', e);
      }

      // 2. Build FormData
      const fd = new FormData();
      fd.append('video', videoFile);
      if (thumbBlob) fd.append('thumbnail', thumbBlob, 'thumb.jpg');
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('sender', form.sender);
      fd.append('cta_label', form.cta_label);

      // 3. Upload with progress
      const data = await uploadWithProgress<UploadResponse>(
        `${API_BASE}/api/upload`,
        fd,
        setProgress
      );

      setResult(data);
      setStep('done');
    } catch (err) {
      alert(`Upload failed: ${String(err)}`);
    } finally {
      setUploading(false);
    }
  }

  function copyLink() {
    if (!result) return;
    navigator.clipboard.writeText(result.url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function reset() {
    if (videoURL) URL.revokeObjectURL(videoURL);
    setStep('upload');
    setVideoFile(null);
    setVideoURL('');
    setResult(null);
    setProgress(0);
    setThumbDataURL('');
    setForm({ title: '', description: '', sender: 'Usman @ BCB', cta_label: 'Watch now →' });
  }

  // ─── Render ────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-bcb-cream">
      {/* Header */}
      <header className="bg-bcb-dark border-b border-bcb-dark px-6 py-4 flex items-center justify-between">
        <div className="font-anton text-2xl text-white tracking-wide">
          BCB <span className="text-bcb-red">Outreach</span>
        </div>
        <span className="text-xs font-dm text-gray-400 border border-gray-700 px-3 py-1 rounded-sm">
          Video Link Generator
        </span>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12">
        {/* STEP 1: Upload Zone */}
        {step === 'upload' && (
          <div>
            <h1 className="font-anton text-4xl mb-2">Upload Your Outreach Video</h1>
            <p className="text-bcb-gray font-dm mb-8">Generate a shareable link that renders a thumbnail on LinkedIn.</p>

            <div
              className={`border-2 border-dashed rounded-sm p-16 text-center cursor-pointer transition-colors ${
                dragOver ? 'border-bcb-red bg-red-50' : 'border-bcb-border hover:border-bcb-red'
              }`}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
              />
              <div className="text-5xl mb-4">↑</div>
              <p className="font-dm font-medium text-lg mb-1">Drop your video here</p>
              <p className="font-dm text-bcb-gray text-sm">MP4, MOV, WebM · up to 500MB</p>
              <button className="mt-6 bg-bcb-dark text-white font-dm font-medium px-6 py-2.5 text-sm hover:bg-bcb-red transition-colors">
                Browse files
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Preview + Form */}
        {(step === 'form' || (step === 'done' && uploading)) && (
          <div>
            {/* Video preview */}
            <div className="bg-black rounded-sm overflow-hidden mb-6">
              <video
                ref={videoRef}
                src={videoURL}
                controls
                className="w-full max-h-80 object-contain"
              />
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="font-dm font-medium text-sm">{videoFile?.name}</p>
                <p className="font-dm text-bcb-gray text-xs">
                  {videoFile ? `${(videoFile.size / 1024 / 1024).toFixed(1)} MB` : ''}
                </p>
              </div>
              <button onClick={reset} className="text-xs font-dm border border-bcb-border px-3 py-1.5 hover:border-bcb-red transition-colors">
                ↩ Change video
              </button>
            </div>

            {/* Metadata form */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-dm font-medium text-bcb-gray mb-1.5 uppercase tracking-wider">Video title (shows on LinkedIn)</label>
                <input
                  type="text"
                  maxLength={90}
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border border-bcb-border bg-white font-dm text-sm px-3 py-2.5 focus:outline-none focus:border-bcb-red transition-colors"
                  placeholder="e.g. Personalised intro for Affinity"
                />
              </div>
              <div>
                <label className="block text-xs font-dm font-medium text-bcb-gray mb-1.5 uppercase tracking-wider">Description</label>
                <textarea
                  maxLength={160}
                  rows={2}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-bcb-border bg-white font-dm text-sm px-3 py-2.5 focus:outline-none focus:border-bcb-red transition-colors resize-none"
                  placeholder="Quick 60-sec demo of how we'd automate your customer support..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-dm font-medium text-bcb-gray mb-1.5 uppercase tracking-wider">Sender</label>
                  <input
                    type="text"
                    value={form.sender}
                    onChange={e => setForm(f => ({ ...f, sender: e.target.value }))}
                    className="w-full border border-bcb-border bg-white font-dm text-sm px-3 py-2.5 focus:outline-none focus:border-bcb-red transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-dm font-medium text-bcb-gray mb-1.5 uppercase tracking-wider">CTA label</label>
                  <input
                    type="text"
                    value={form.cta_label}
                    onChange={e => setForm(f => ({ ...f, cta_label: e.target.value }))}
                    className="w-full border border-bcb-border bg-white font-dm text-sm px-3 py-2.5 focus:outline-none focus:border-bcb-red transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Progress bar */}
            {uploading && (
              <div className="mb-4">
                <div className="flex justify-between text-xs font-dm text-bcb-gray mb-1.5">
                  <span>Uploading…</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 bg-bcb-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-bcb-red transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleGenerate}
              disabled={uploading || !form.title}
              className="w-full bg-bcb-red text-white font-dm font-semibold py-3.5 text-base hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {uploading ? `Uploading… ${progress}%` : '→ Generate shareable link'}
            </button>
          </div>
        )}

        {/* STEP 3: Done */}
        {step === 'done' && result && (
          <div>
            <h2 className="font-anton text-3xl mb-1">Link ready.</h2>
            <p className="font-dm text-bcb-gray text-sm mb-6">Paste this into LinkedIn — it will render a video thumbnail card.</p>

            {/* Link box */}
            <div className="bg-white border border-bcb-border p-4 mb-6">
              <div className="flex items-center gap-3">
                <p className="flex-1 font-mono text-xs text-bcb-gray break-all">{result.url}</p>
                <button
                  onClick={copyLink}
                  className={`text-xs font-dm font-medium px-4 py-2 border transition-colors whitespace-nowrap ${
                    copied ? 'border-green-500 text-green-600' : 'border-bcb-border hover:border-bcb-red'
                  }`}
                >
                  {copied ? '✓ Copied' : 'Copy link'}
                </button>
              </div>
            </div>

            {/* LinkedIn OG preview */}
            <p className="text-xs font-dm font-medium text-bcb-gray uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <span className="text-blue-600">in</span> LinkedIn preview
            </p>
            <div className="border border-bcb-border max-w-sm overflow-hidden rounded-sm bg-white">
              <div className="aspect-video bg-bcb-dark relative flex items-center justify-center overflow-hidden">
                {thumbDataURL ? (
                  <img src={thumbDataURL} alt="thumbnail" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-white text-3xl opacity-30">▶</div>
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                    <span className="text-bcb-dark text-lg ml-0.5">▶</span>
                  </div>
                </div>
              </div>
              <div className="p-3">
                <p className="font-dm font-semibold text-sm text-bcb-dark leading-snug mb-0.5">
                  {form.title || 'Video title'}
                </p>
                <p className="font-dm text-xs text-bcb-gray truncate">
                  {form.description || 'Description'}
                </p>
                <p className="font-dm text-xs text-bcb-gray uppercase tracking-wider mt-1 opacity-60">
                  bettercallbot.com · video
                </p>
              </div>
            </div>

            <button
              onClick={reset}
              className="mt-6 w-full border border-bcb-border font-dm font-medium py-3 text-sm hover:border-bcb-dark transition-colors"
            >
              + New outreach video
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
