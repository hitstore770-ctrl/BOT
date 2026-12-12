/**
 * נגן אודיו היכרות מינימליסטי: Play/Pause, קו התקדמות נגיש, מהירות 1x/1.25x,
 * וזיכרון מיקום+מהירות בעוגיית audio_progress (7 ימים).
 */
import * as cookies from '../lib/cookieManager';
import { track } from './analytics';

interface Progress { t: number; r: number }
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function initAudio() {
  document.querySelectorAll<HTMLElement>('[data-audio]').forEach((root) => {
    const audio = root.querySelector<HTMLAudioElement>('[data-audio-el]')!;
    const toggle = root.querySelector<HTMLButtonElement>('[data-audio-toggle]')!;
    const seek = root.querySelector<HTMLInputElement>('[data-audio-seek]')!;
    const cur = root.querySelector<HTMLElement>('[data-audio-current]')!;
    const durEl = root.querySelector<HTMLElement>('[data-audio-duration]')!;
    const speedBtn = root.querySelector<HTMLButtonElement>('[data-audio-speed]')!;
    const src = root.dataset.src!;
    let duration = Number(root.dataset.duration) || 45;
    let loaded = false;
    let lastSave = 0;

    const saved = cookies.get<Progress>('audio_progress');
    let rate = saved?.r === 1.25 ? 1.25 : 1;
    let startAt = saved && saved.t > 0 && saved.t < duration - 1 ? saved.t : 0;

    const paint = (t: number) => {
      cur.textContent = fmt(t);
      seek.value = String(t);
      seek.style.setProperty('--fill', `${(t / duration) * 100}%`);
      seek.setAttribute('aria-valuetext', `${fmt(t)} מתוך ${fmt(duration)}`);
    };
    const paintSpeed = () => {
      speedBtn.textContent = `${rate}x`;
      speedBtn.setAttribute('aria-label', `מהירות ניגון: ${rate}x`);
    };
    const save = (force = false) => {
      const now = Date.now();
      if (!force && now - lastSave < 2000) return;
      lastSave = now;
      cookies.set('audio_progress', { t: Math.round(audio.currentTime * 10) / 10, r: rate });
    };
    paint(startAt);
    paintSpeed();

    const load = () => {
      if (loaded) return;
      loaded = true;
      audio.src = src;
      audio.preload = 'auto';
      audio.playbackRate = rate;
      if (startAt) audio.currentTime = startAt;
    };

    toggle.addEventListener('click', async () => {
      if (root.classList.contains('is-unavailable')) return;
      load();
      if (audio.paused) {
        try {
          await audio.play();
        } catch {
          /* חסימת ניגון אוטומטי / קובץ חסר */
        }
      } else {
        audio.pause();
      }
    });

    audio.addEventListener('play', () => {
      root.classList.add('is-playing');
      toggle.setAttribute('aria-label', toggle.dataset.labelPause!);
      track('audio_play');
    });
    audio.addEventListener('pause', () => {
      root.classList.remove('is-playing');
      toggle.setAttribute('aria-label', toggle.dataset.labelPlay!);
      save(true);
    });
    audio.addEventListener('loadedmetadata', () => {
      if (isFinite(audio.duration) && audio.duration > 0) {
        duration = audio.duration;
        seek.max = String(duration);
        durEl.textContent = fmt(duration);
      }
      audio.playbackRate = rate;
    });
    audio.addEventListener('timeupdate', () => {
      paint(audio.currentTime);
      save();
    });
    audio.addEventListener('ended', () => {
      track('audio_complete');
      cookies.set('audio_progress', { t: 0, r: rate });
      paint(0);
    });
    audio.addEventListener('error', () => {
      root.classList.add('is-unavailable');
      root.classList.remove('is-playing');
      toggle.setAttribute('aria-disabled', 'true');
      const label = root.querySelector('.audio__label');
      if (label) label.textContent = 'ההקלטה תעלה בקרוב';
    });

    seek.addEventListener('input', () => {
      const t = Number(seek.value);
      load();
      audio.currentTime = t;
      startAt = t;
      paint(t);
    });
    seek.addEventListener('change', () => save(true));

    speedBtn.addEventListener('click', () => {
      rate = rate === 1 ? 1.25 : 1;
      audio.playbackRate = rate;
      paintSpeed();
      save(true);
    });
  });
}
