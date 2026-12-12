/** תיעוד שגיאות שקט — דגימה, ללא מידע אישי */
import { config } from './config';
let sent = 0;
function report(msg: string, src = '') {
  const url = config().integrations.errorEndpoint;
  if (!url || sent >= 5) return;
  sent++;
  const body = JSON.stringify({ m: String(msg).slice(0, 300), s: String(src).slice(0, 200), p: location.pathname, ua: navigator.userAgent.slice(0, 160) });
  try { navigator.sendBeacon?.(url, new Blob([body], { type: 'application/json' })); } catch { /* שקט */ }
}
export function initErrors() {
  addEventListener('error', (e) => report(e.message, `${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => report(String((e as PromiseRejectionEvent).reason)));
}
