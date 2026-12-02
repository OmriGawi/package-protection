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
    title: "צילום לפני משלוח",
    body: "לכל חבילה המערכת נותנת מספר. כותבים אותו על הקרטון ומעלים 4 תמונות לפחות, לפני שהיא יוצאת לדרך.",
    badges: [{ text: "4 תמונות לפחות", color: "var(--blue)", bg: "var(--blue-soft)" }],
  },
  {
    title: "שליחה",
    body: "שולחים את המשלוח, והחבילות שבו יוצאות לדרך. מרגע זה כל חבילה מחכה לצד השני.",
    badges: [{ text: WORKFLOW_TEXT.SHIPPED, color: "var(--blue)", bg: "var(--blue-soft)" }],
  },
  {
    title: "קבלה וצילום",
    body: "כשהחבילה מגיעה, פותחים את המשלוח ומצלמים אותה שוב, ישר מהשורה שלה ברשימה. בלי לחפש אותה מחדש.",
    badges: [{ text: WORKFLOW_TEXT.CHECKING, color: "var(--purple)", bg: "var(--purple-soft)" }],
  },
  {
    title: "תוצאת בדיקה",
    body: "בדיקת הפגיעה משווה בין תמונות השליחה לתמונות הקבלה ומחזירה אחת משלוש תשובות ברורות.",
    badges: [VERDICT_INFO.INTACT, VERDICT_INFO.OPENED, VERDICT_INFO.INCONCLUSIVE],
  },
  {
    title: "סקירת מנהל",
    body: "בלוח הבקרה מנהל המלאי רואה כל חבילה מכל משלוח, ומה שנפתח או דורש בדיקה עולה ראשון. אחרי בדיקה פיזית מאשרים תקינה או נפתחה, ומתעדים מה נמצא.",
    badges: [{ text: "לוח בקרה", color: "var(--brand)", bg: "var(--blue-soft)" }],
  },
];

/** The closing statement, revealed word by word as it is scrolled through. */
export const STATEMENT = "כל חבילה. כל משלוח. תשובה אחת ברורה, בלי לפתוח את הקרטון.";
