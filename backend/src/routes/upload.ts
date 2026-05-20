import { Router, Request, Response } from 'express';
import multer from 'multer';
import { generateSlug } from '../lib/slug';
import { getStorage } from '../lib/storage';
import { insertVideo } from '../lib/db';

export const uploadRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'video' && !file.mimetype.startsWith('video/')) {
      return cb(new Error('Only video files are allowed'));
    }
    if (file.fieldname === 'thumbnail' && !file.mimetype.startsWith('image/')) {
      return cb(new Error('Thumbnail must be an image'));
    }
    cb(null, true);
  },
});

uploadRouter.post(
  '/',
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]),
  async (req: Request, res: Response) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]>;
      const videoFile = files['video']?.[0];
      const thumbFile = files['thumbnail']?.[0];

      if (!videoFile) return res.status(400).json({ error: 'No video file provided' });

      const { title, description, sender, cta_label } = req.body;
      if (!title) return res.status(400).json({ error: 'title is required' });

      const slug = generateSlug(title);
      const storage = getStorage();

      const videoExt = videoFile.mimetype.split('/')[1].replace('quicktime', 'mov');
      const videoKey = `videos/${slug}.${videoExt}`;
      const thumbKey = `thumbs/${slug}.jpg`;

      const [videoUrl, thumbUrl] = await Promise.all([
        storage.upload(videoKey, videoFile.buffer, videoFile.mimetype),
        thumbFile
          ? storage.upload(thumbKey, thumbFile.buffer, 'image/jpeg')
          : Promise.resolve(''),
      ]);

      const record = insertVideo({
        slug,
        title,
        description: description || null,
        sender: sender || 'Usman @ BCB',
        cta_label: cta_label || 'Watch now →',
        video_key: videoKey,
        thumb_key: thumbKey,
        video_url: videoUrl,
        thumb_url: thumbUrl,
      });

      const publicBase =
        process.env.PUBLIC_BASE_URL ||
        `http://localhost:${process.env.PORT || 3001}`;

      return res.json({
        slug: record.slug,
        url: `${publicBase}/v/${record.slug}`,
        video_url: record.video_url,
        thumbnail_url: record.thumb_url,
      });
    } catch (err) {
      console.error('Upload error:', err);
      return res.status(500).json({ error: String(err) });
    }
  }
);
