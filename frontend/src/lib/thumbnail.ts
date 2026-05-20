export async function captureFrame(
  videoEl: HTMLVideoElement,
  atFraction = 0.15
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!videoEl.duration || isNaN(videoEl.duration)) {
      return reject(new Error('Video duration not available'));
    }

    const prevTime = videoEl.currentTime;
    videoEl.currentTime = videoEl.duration * atFraction;

    videoEl.onseeked = () => {
      videoEl.onseeked = null;

      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;

      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Could not get canvas context'));

      ctx.drawImage(videoEl, 0, 0, 1280, 720);

      canvas.toBlob(
        (blob) => {
          videoEl.currentTime = prevTime;
          if (blob) resolve(blob);
          else reject(new Error('toBlob returned null'));
        },
        'image/jpeg',
        0.92
      );
    };
  });
}

export function uploadWithProgress<T>(
  url: string,
  formData: FormData,
  onProgress: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as T);
        } catch {
          reject(new Error('Failed to parse server response'));
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

    xhr.open('POST', url);
    xhr.send(formData);
  });
}
