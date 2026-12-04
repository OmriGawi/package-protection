import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { HeroVisual } from "../components/welcome/HeroVisual";
import { STORY } from "../components/welcome/story";
import { readingLine, storyProgress, useReducedMotion } from "../lib/motion";
import { useReveal } from "../lib/reveal";
import "./welcome.css";

/**
 * The entry page at `/welcome` (DESIGN.md §4.5): what the app is for, told as
 * the product flow beside a 3D package that acts it out, with a way into each
 * role's screen. It is the one place the app is allowed to perform — the work
 * screens behind it stay quick — so it is lazy-loaded from `App.tsx`, its
 * stylesheet and fonts travel with it, and its 3D scene is lazy-loaded again
 * from here.
 *
 * Motion is CSS, the Web Animations API and one scroll listener: one reveal,
 * one scroll-driven scene, nothing else. With reduced motion the page is the
 * same content, still, with a drawn picture in place of the scene.
 */
export default function WelcomePage() {
  const still = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLOListElement>(null);
  const stageBox = useRef<HTMLDivElement>(null);
  // Written on scroll, read by the 3D scene every frame: a ref, not state, so
  // scrolling re-renders nothing but the step highlight when it changes.
  const stage = useRef(0);
  const [activeStep, setActiveStep] = useState(0);

  useReveal(root, still);

  useEffect(() => {
    const list = steps.current;
    if (still || !list) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = list.getBoundingClientRect();
      // On a desktop the stage sits beside the copy and the line is the
      // middle of the screen; on a phone it is a full-width band across the
      // top, and the copy is read in the space below it.
      const band = stageBox.current?.getBoundingClientRect();
      const covering = band && band.width > window.innerWidth * 0.8 ? band.bottom : 0;
      const progress = storyProgress(rect.top, rect.height, readingLine(window.innerHeight, covering));
      stage.current = progress * STORY.length;
      setActiveStep(Math.min(STORY.length - 1, Math.floor(progress * STORY.length)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      stage.current = 0;
    };
  }, [still]);

  // The page is several screens tall. Leaving it from part-way down would open
  // the next screen at the same offset — a work table with its heading and
  // filters above the fold — so leaving always returns to the top.
  useEffect(() => () => window.scrollTo(0, 0), []);

  return (
    <div ref={root} className={still ? "welcome is-still" : "welcome"}>
      <header className="welcome-bar">
        <div className="welcome-container welcome-bar-inner">
          <Link to="/welcome" className="welcome-brand">
            <Logo />
            <span>Package Protection</span>
          </Link>
          <nav className="welcome-nav" aria-label="ניווט ראשי">
            <Link to="/deliveries">המשלוחים שלי</Link>
            <Link to="/dashboard">לוח בקרה</Link>
          </nav>
          <div className="welcome-bar-end">
            <ThemeToggle />
            <Link to="/deliveries" className="welcome-button is-small">
              כניסה למערכת
            </Link>
          </div>
        </div>
      </header>

      <main id="main" aria-label="תוכן ראשי">
        <div className="welcome-container welcome-story">
          <div ref={stageBox} className="welcome-stage" aria-hidden={still ? undefined : true}>
            <HeroVisual still={still} stage={stage} />
          </div>

          <div className="welcome-copy">
            <section className="welcome-hero" aria-labelledby="welcome-title">
              <h1 id="welcome-title" className="welcome-title">
                <span data-reveal="64">נחתם בתמונה.</span>{" "}
                <span data-reveal="64">נבדק בתמונה.</span>
              </h1>
              <p className="welcome-lead" data-reveal="64">
                מצלמים כל חבילה ביציאה ובהגעה, וההשוואה אומרת אם נפתחה בדרך.
              </p>
              <div className="welcome-actions" data-reveal="64">
                <Link to="/deliveries" className="welcome-button">
                  המשלוחים שלי
                </Link>
                <Link to="/dashboard" className="welcome-link">
                  לוח הבקרה למנהלים
                </Link>
              </div>
            </section>

            <ol ref={steps} className="welcome-steps" aria-label="איך זה עובד">
              {STORY.map((step, index) => (
                <li
                  key={step.title}
                  className={!still && index === activeStep ? "welcome-step is-active" : "welcome-step"}
                >
                  <span className="welcome-step-number" data-reveal>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="welcome-step-title" data-reveal>
                    {step.title}
                  </h2>
                  <p className="welcome-step-body" data-reveal>
                    {step.body}
                  </p>
                  <div className="welcome-badges" data-reveal>
                    {step.badges.map((badge) => (
                      <span key={badge.text} className="welcome-badge" style={{ color: badge.color, background: badge.bg }}>
                        {badge.text}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <section className="welcome-roles" aria-labelledby="welcome-roles-title">
          <div className="welcome-container">
            <h2 id="welcome-roles-title" data-reveal>
              מאיפה מתחילים
            </h2>
            <p className="welcome-roles-lead" data-reveal>
              שני מסכים, אחד לכל תפקיד. אפשר לעבור ביניהם בכל רגע מהכותרת.
            </p>
            <div className="welcome-role-grid">
              <Link to="/deliveries" className="welcome-role" data-reveal>
                <span className="welcome-role-who">לעובדים ששולחים ומקבלים</span>
                <span className="welcome-role-name">המשלוחים שלי</span>
                <span className="welcome-role-body">
                  פתיחת משלוח, צילום החבילות ביציאה ובהגעה, ומעקב אחרי כל משלוח ששלחת.
                </span>
              </Link>
              <Link to="/dashboard" className="welcome-role" data-reveal>
                <span className="welcome-role-who">למנהלי מלאי</span>
                <span className="welcome-role-name">לוח בקרה</span>
                <span className="welcome-role-body">
                  כל החבילות מכל המשלוחים במקום אחד, וקודם כל מה שדורש טיפול.
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="welcome-footer">
        <div className="welcome-container">
          <span>Package Protection</span>
          <span>כלי פנימי לבדיקת חבילות במשלוח</span>
        </div>
      </footer>
    </div>
  );
}
