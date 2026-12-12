import type { Segment } from '../config/contentConfig';

export interface ClientTrack {
  route: string; guideRoute: string; pdf: string; label: string; returningLabel: string;
  whatsappText: string; shareText: string; claimCta: string; claimedCta: string; guideName: string;
}
export interface ClientConfig {
  whatsappNumber: string;
  whatsappDefault: string;
  tracks: Record<Segment, ClientTrack>;
  admin: any;
  integrations: { leadEndpoint: string; analyticsEndpoint: string; errorEndpoint: string; liveConfigUrl: string; portalLoginEndpoint: string; shortenerEndpoint: string };
  errors: Record<string, string>;
  discreetTitle: string;
  nudges: any;
  site: string;
}

let cached: ClientConfig | null = null;
export function config(): ClientConfig {
  if (!cached) {
    const el = document.getElementById('client-config');
    cached = JSON.parse(el?.textContent || '{}');
  }
  return cached!;
}

export const isSegment = (v: unknown): v is Segment => v === 'shidduchim' || v === 'kalla' || v === 'coaching30';

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));

export const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-no-motion');

export function announce(msg: string) {
  const r = document.getElementById('live-region');
  if (!r) return;
  r.textContent = '';
  requestAnimationFrame(() => (r.textContent = msg));
}
