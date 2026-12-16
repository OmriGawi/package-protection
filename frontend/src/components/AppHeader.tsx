import { Link, useLocation } from "react-router-dom";
import { currentDestination } from "../lib/navigation";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/** Both destinations are reachable by anyone: there is no login (DESIGN.md §6,
 *  §9), so role-gating the manager view would be theatre. Real Employee vs
 *  Inventory-Manager access is a Keycloak realm-role concern in production. */
const NAV = [
  { to: "/deliveries", label: "המשלוחים שלי" },
  { to: "/dashboard", label: "לוח בקרה" },
];

/**
 * The rail: brand, the two destinations, and the theme switch. A dark field on
 * the right edge of a light page, because the page reads from the right; on a
 * phone it folds into a top bar with the destinations as a segmented pair.
 */
export function AppHeader() {
  const location = useLocation();
  const current = currentDestination(location.pathname, new URLSearchParams(location.search));

  return (
    <header className="rail">
      <div className="rail-brand">
        <Logo size={28} />
        <div className="rail-brand-text">
          <span className="rail-brand-name">Package Protection</span>
          <span className="rail-brand-sub">מערכת להגנה על אריזות</span>
        </div>
      </div>

      <nav className="rail-nav" aria-label="ניווט ראשי">
        {/* Link rather than NavLink: NavLink decides "current" by path
            prefix, which files a delivery opened from the dashboard under
            המשלוחים שלי. aria-current follows the same answer as the look. */}
        {NAV.map((item) => {
          const active = current === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={active ? "nav-link is-active" : "nav-link"}
            >
              {/* Lit on the current page — the marker's yellow, the one place
                  the rail uses it. */}
              <span className="nav-link-mark" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="rail-foot">
        <span className="rail-tagline">אבטחת אריזות מקצה לקצה</span>
        <ThemeToggle />
      </div>
    </header>
  );
}
