/**
 * שער הכניסה לנשים בלבד.
 */
import * as cookies from '../lib/cookieManager';
import { markGatePassed } from './bus';
import { track } from './analytics';
import { reducedMotion } from './config';

const EXIT_URL = 'https://www.google.com';

function release() {
  document.getElementById('site')?.removeAttribute('inert');
  document.documentElement.classList.add('gate-ok');
  markGatePassed();
}

export function initGate() {
  const html = document.documentElement;
  const gate = document.getElementById('gate');

  if (html.classList.contains('gate-ok') || !gate) {
    release();
    return;
  }

  const yes = gate.querySelector<HTMLButtonElement>('[data-gate="yes"]');
  const no = gate.querySelector<HTMLButtonElement>('[data-gate="no"]');
  // פוקוס ראשוני בתוך השער (התוכן מאחור נעול ב-inert)
  requestAnimationFrame(() => yes?.focus({ preventScroll: true }));

  yes?.addEventListener('click', () => {
    cookies.set('gender_verified', 'true');
    cookies.remove('access_denied');
    track('gate_yes');
    const done = () => {
      release();
      gate.remove();
      document.getElementById('main')?.focus({ preventScroll: true });
    };
    if (reducedMotion()) return done();
    gate.classList.add('is-leaving');
    setTimeout(done, 300);
  });

  no?.addEventListener('click', () => {
    cookies.set('access_denied', 'true');
    track('gate_no');
    // replace: הדף נמחק מהיסטוריית "חזור"
    window.location.replace(EXIT_URL);
  });
}

/** יציאה מהירה מהפוטר */
export function initQuickExit() {
  const go = () => {
    try { document.body.style.visibility = 'hidden'; } catch { /* */ }
    window.location.replace(EXIT_URL);
  };
  document.querySelectorAll('[data-quick-exit]').forEach((b) => b.addEventListener('click', go));
}
