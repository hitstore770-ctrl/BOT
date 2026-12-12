/**
 * נקודת הכניסה של צד הלקוח. מודולרי, ללא ספריות צד שלישי.
 * סדר: שער → מאפיין קהל → ממשק → תכונות שתלויות באישור השער.
 */
import { initGate, initQuickExit } from './gate';
import { onGatePassed } from './bus';
import { initAnalytics } from './analytics';
import { initErrors } from './errors';
import { captureUtm, readStageParam } from './segment';
import { initHeader, initReveal, initDiscreetTitle, initSegmentPickers } from './ui';
import { initDialogs, initDrawer } from './dialogs';
import { initTestimonials, initFaq, initAccordions } from './tabs';
import { initAudio } from './audio';
import { initLeadForms, initQuestionForm } from './forms';
import {
  initQuiz, initConsent, initCookieReset, initA11yMenu, initWhatsapp,
  initVisitNudge, initExitIntent, initCalendar, initLiveConfig, initPwa,
} from './features';

const safe = (fn: () => void) => {
  try {
    fn();
  } catch (e) {
    console.error(e);
  }
};

safe(initErrors);
safe(initAnalytics);
safe(initQuickExit);
safe(initA11yMenu);
safe(initGate);

// מאפיין קהל: תמיד (נשמר זמנית בסשן עד הסכמה)
safe(readStageParam);
safe(captureUtm);

// ממשק
safe(initHeader);
safe(initReveal);
safe(initDiscreetTitle);
safe(initSegmentPickers);
safe(initDialogs);
safe(initDrawer);
safe(initTestimonials);
safe(initFaq);
safe(initAccordions);
safe(initAudio);
safe(initLeadForms);
safe(initQuestionForm);
safe(initQuiz);
safe(initCookieReset);
safe(initWhatsapp);
safe(initCalendar);
safe(initPwa);
void initLiveConfig();

// רק אחרי מעבר השער
onGatePassed(() => {
  safe(initConsent);
  safe(initVisitNudge);
  safe(initExitIntent);
});
