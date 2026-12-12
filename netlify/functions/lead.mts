import type { Config, Context } from '@netlify/functions';
import { handleLead } from '../../server/leadHandler';

export default async (req: Request, context: Context) => handleLead(req, process.env, context.ip);
export const config: Config = { path: '/api/lead' };
