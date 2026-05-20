import { Router, Request, Response } from 'express';
import { getVideoBySlug } from '../lib/db';

export const videoRouter = Router();

videoRouter.get('/:slug', (req: Request, res: Response) => {
  const video = getVideoBySlug(req.params.slug);
  if (!video) return res.status(404).json({ error: 'Video not found' });
  return res.json(video);
});
