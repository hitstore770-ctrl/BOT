import type { Config, Context } from '@netlify/functions';
import { handleBeacon } from '../../server/leadHandler';

export default async (req: Request, context: Context) => handleBeacon(req, process.env, 'events', context.ip);
export const config: Config = { path: '/api/events' };
