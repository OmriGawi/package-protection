import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { HeroVisual } from "../components/welcome/HeroVisual";
import { STATEMENT, STORY } from "../components/welcome/story";
import { useReducedMotion } from "../lib/motion";

gsap.registerPlugin(useGSAP);

/**
 * The entry page at `/welcome` (DESIGN.md §4.5): what the app is for, told as
 * the product flow, with a way into each role's screen. It is the one place
 * the app is allowed to perform — the work screens behind it stay quick — so
 * it is lazy-loaded from `App.tsx`, and its 3D scene is lazy-loaded again from
 * here, which keeps GSAP and three.js out of every other route's bundle.
 *
 * With reduced motion the page is the same content, still: no scroll-scrubbed
 * animation, no pinning, and a drawn picture in place of the scene.
 */
export default function WelcomePage() {
  const still = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  // Written by the scroll trigger, read by the 3D scene every frame.
  const stage = useRef(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => () => window.scrollTo(0, 0), []);

  useGSAP(
    () => {
      if (still) return;
      // Registered here rather than at import: ScrollTrigger reads matchMedia
      // the moment it is registered, and a browser that has none is one this
      // page has already decided to keep still.
      gsap.registerPlugin(ScrollTrigger);

      // Opacity, not autoAlpha: autoAlpha hides with visibility, which takes
      // not-yet-revealed text out of the accessibility tree until it is scrolled to.
      gsap.from(".welcome-reveal", {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.08,
      });

      // One trigger across the five steps drives the scene: each step is the
      // same height, so progress × 5 is the step being read plus how far in.
      ScrollTrigger.create({
        trigger: ".welcome-steps",
        start: "top center",
        end: "bottom center",
        onUpdate: (self) => {
          stage.current = self.progress * STORY.length;
          setActiveStep(Math.min(STORY.length - 1, Math.floor(self.progress * STORY.length)));
        },
      });

      for (const step of gsap.utils.toArray<HTMLElement>(".welcome-step")) {
        gsap.from(step.children, {
          y: 36,
          opacity: 0,
          duration: 0.7,
          ease: "power2.out",
          stagger: 0.07,
          scrollTrigger: { trigger: step, start: "top 78%", toggleActions: "play none none reverse" },
        });
      }

      // Pinned while it is read: the words light up one by one as you scroll,
      // and the page only moves on once the sentence is whole.
      gsap
        .timeline({
          scrollTrigger: {
            trigger: ".welcome-statement",
            start: "top top",
            end: "+=110%",
            pin: true,
            scrub: 0.6,
          },
        })
        .fromTo(".welcome-word", { opacity: 0.14 }, { opacity: 1, stagger: 0.12, ease: "none" });

      gsap.from(".welcome-role", {
        y: 44,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".welcome-roles", start: "top 80%" },
      });
    },
    // Turning reduced motion on mid-visit reverts every tween and trigger.
    { scope: root, dependencies: [still], revertOnUpdate: true }
  );

  return (
    <div ref={root} className={still ? "welcome is-still" : "welcome"}>
      <header className="welcome-bar">
        <div className="welcome-bar-inner">
          <Link to="/welcome" className="welcome-brand">
            <Logo />
            <span>Package Protection</span>
          </Link>
          <div className="welcome-bar-actions">
            <ThemeToggle />
            <Link to="/deliveries" className="btn-primary welcome-bar-cta">
              כניסה למערכת
            </Link>
          </div>
        </div>
      </header>

      <main id="main" aria-label="תוכן ראשי">
        <section className="welcome-story" aria-labelledby="welcome-title">
          <div className="welcome-stage" aria-hidden={still ? undefined : true}>
            <div className="welcome-stage-glow" />
            <HeroVisual still={still} stage={stage} />
          </div>

          <div className="welcome-copy">
            <div className="welcome-hero">
              <p className="welcome-eyebrow welcome-reveal">בדיקת פגיעה לחבילות במשלוח</p>
              <h1 id="welcome-title" className="welcome-title">
                <span className="welcome-reveal">יודעים אם החבילה</span>{" "}
                <span className="welcome-reveal welcome-title-accent">נפתחה בדרך.</span>
              </h1>
              <p className="welcome-lead welcome-reveal">
                מצלמים כל חבילה לפני המשלוח ואחרי הקבלה. בדיקת הפגיעה משווה בין התמונות ומחזירה
                תשובה ברורה: תקינה, נפתחה או דורש בדיקה.
              </p>
              <div className="welcome-actions welcome-reveal">
                <Link to="/deliveries" className="btn-primary welcome-cta">
                  המשלוחים שלי
                </Link>
                <Link to="/dashboard" className="welcome-cta-quiet">
                  לוח בקרה
                </Link>
              </div>
              <dl className="welcome-facts welcome-reveal">
                <div>
                  <dt>4+</dt>
                  <dd>תמונות לכל חבילה, בכל צד</dd>
                </div>
                <div>
                  <dt>3</dt>
                  <dd>תשובות אפשריות לכל בדיקה</dd>
                </div>
                <div>
                  <dt>2</dt>
                  <dd>מסכים: עובד ומנהל מלאי</dd>
                </div>
              </dl>
              <p className="welcome-scroll-hint welcome-reveal" aria-hidden="true">
                איך זה עובד
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </p>
            </div>

            <ol className="welcome-steps" aria-label="איך זה עובד">
              {STORY.map((step, index) => (
                <li
                  key={step.title}
                  className={!still && index === activeStep ? "welcome-step is-active" : "welcome-step"}
                >
                  <span className="welcome-step-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="welcome-step-title">{step.title}</h2>
                  <p className="welcome-step-body">{step.body}</p>
                  <div className="welcome-badges">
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
        </section>

        <section className="welcome-statement" aria-label="בשורה התחתונה">
          <p className="welcome-statement-text">
            {STATEMENT.split(" ").map((word, index) => (
              <span key={index} className="welcome-word">
                {word}{" "}
              </span>
            ))}
          </p>
        </section>

        <section className="welcome-roles" aria-labelledby="welcome-roles-title">
          <h2 id="welcome-roles-title" className="welcome-roles-title">
            מאיפה מתחילים
          </h2>
          <div className="welcome-role-grid">
            <Link to="/deliveries" className="welcome-role">
              <span className="welcome-role-kicker">עובד</span>
              <span className="welcome-role-name">המשלוחים שלי</span>
              <span className="welcome-role-body">
                יצירת משלוח, צילום חבילות לפני שליחה ואחרי קבלה, ומעקב אחרי כל משלוח ששלחת.
              </span>
              <span className="welcome-role-go" aria-hidden="true">←</span>
            </Link>
            <Link to="/dashboard" className="welcome-role">
              <span className="welcome-role-kicker">מנהל מלאי</span>
              <span className="welcome-role-name">לוח בקרה</span>
              <span className="welcome-role-body">
                כל החבילות מכל המשלוחים במקום אחד, ממוינות כך שמה שדורש טיפול מופיע ראשון.
              </span>
              <span className="welcome-role-go" aria-hidden="true">←</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="welcome-footer">Package Protection · כלי פנימי</footer>
    </div>
  );
}
