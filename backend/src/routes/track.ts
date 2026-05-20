import { Router, Request, Response } from 'express';
import { incrementViews, incrementClicks, addWatchSeconds } from '../lib/db';

export const trackRouter = Router();

trackRouter.post('/', (req: Request, res: Response) => {
  const { slug, event, seconds_watched } = req.body;

  if (!slug || !event) {
    return res.status(400).json({ error: 'slug and event are required' });
  }

  switch (event) {
    case 'view':
      incrementViews(slug);
      break;
    case 'click':
      incrementClicks(slug);
      break;
    case 'heartbeat':
      if (typeof seconds_watched === 'number') {
        addWatchSeconds(slug, seconds_watched);
      }
      break;
    default:
      return res.status(400).json({ error: 'Invalid event type' });
  }

  return res.json({ ok: true });
});
