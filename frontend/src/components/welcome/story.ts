import { VERDICT_INFO, WORKFLOW_TEXT, type BadgeInfo } from "../../lib/display";

/**
 * The product flow the entry page tells, one step per scroll panel. The order
 * is the order the 3D scene acts it out in (`HeroScene` reads the same index),
 * and the badges reuse the app's own copy from `lib/display.ts` so the page
 * never names a state differently from the screen it leads into.
 */
export interface StoryStep {
  title: string;
  body: string;
  badges: BadgeInfo[];
}

export const STORY: StoryStep[] = [
  {
    title: "צילום ביציאה",
    body: "המערכת נותנת לכל חבילה מספר. כותבים אותו על הקרטון ומצלמים ארבעה צדדים לפחות, לפני שהיא יוצאת.",
    badges: [{ text: "4 תמונות לפחות", color: "var(--blue)", bg: "var(--blue-soft)" }],
  },
  {
    title: "בדרך",
    body: "המשלוח נשלח והחבילות יוצאות לדרך. כל קרע וכל סרט הדבקה חדש ישאירו סימן.",
    badges: [{ text: WORKFLOW_TEXT.SHIPPED, color: "var(--blue)", bg: "var(--blue-soft)" }],
  },
  {
    title: "צילום בהגעה",
    body: "כשהחבילה מגיעה מצלמים אותה שוב, מאותן זוויות, ישר מהשורה שלה ברשימה.",
    badges: [{ text: WORKFLOW_TEXT.CHECKING, color: "var(--purple)", bg: "var(--purple-soft)" }],
  },
  {
    title: "תוצאת בדיקה",
    body: "ההשוואה בין הצילומים מחזירה אחת משלוש תשובות, ואף אחת מהן לא ניחוש.",
    badges: [VERDICT_INFO.INTACT, VERDICT_INFO.OPENED, VERDICT_INFO.INCONCLUSIVE],
  },
  {
    title: "סקירת מנהל",
    body: "מה שנפתח או דורש בדיקה עולה ראשון בלוח הבקרה. אחרי בדיקה פיזית המנהל מאשר תקינה או נפתחה, ומתעד מה נמצא.",
    badges: [{ text: "לוח בקרה", color: "var(--brand)", bg: "var(--blue-soft)" }],
  },
];
