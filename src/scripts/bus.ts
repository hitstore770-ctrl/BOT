/** אירוע "השער נפתח": תכונות שתלויות בגולשת מאושרת מחכות לו */
type Fn = () => void;
const waiting: Fn[] = [];
let passed = false;

export function onGatePassed(fn: Fn) {
  if (passed) fn();
  else waiting.push(fn);
}
export function markGatePassed() {
  if (passed) return;
  passed = true;
  waiting.splice(0).forEach((fn) => {
    try { fn(); } catch (e) { console.error(e); }
  });
}
export const gatePassed = () => passed;
