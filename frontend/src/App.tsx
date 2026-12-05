import { Component, lazy, Suspense, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import { CreateDeliveryPage } from "./pages/CreateDeliveryPage";
import { DeliveriesPage } from "./pages/DeliveriesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DeliveryPackagesPage } from "./pages/DeliveryPackagesPage";

/** The entry page carries its own stylesheet and fonts (and, one import
 *  further, three.js). Loading it lazily is what keeps the work screens'
 *  bundle the size it was. */
const WelcomePage = lazy(() => import("./pages/WelcomePage"));

export default function App() {
  return (
    <div dir="rtl" className="min-h-screen">
      {/* First stop for a keyboard user on every page, so the header's links
          are not a toll paid before reaching the table. Hidden until focused. */}
      <a href="#main" className="sr-only skip-link">
        דילוג לתוכן הראשי
      </a>
      <Routes>
        <Route path="/" element={<Navigate to="/welcome" replace />} />
        {/* Full-bleed, with its own header: it is not one of the work screens. */}
        <Route
          path="/welcome"
          element={
            <EntryPageBoundary>
              <Suspense fallback={<main id="main" aria-label="תוכן ראשי" aria-busy="true" />}>
                <WelcomePage />
              </Suspense>
            </EntryPageBoundary>
          }
        />
        <Route element={<AppShell />}>
          <Route path="/deliveries" element={<DeliveriesPage />} />
          <Route path="/deliveries/new" element={<CreateDeliveryPage />} />
          <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          {/* An unknown path keeps the header, as it did before the entry page:
              the way back to a real screen stays on screen. */}
          <Route path="*" element={null} />
        </Route>
      </Routes>
    </div>
  );
}

/** The header and the centred column every work screen sits in. */
function AppShell() {
  return (
    <>
      <AppHeader />
      <main id="main" aria-label="תוכן ראשי" className="max-w-7xl mx-auto px-8 py-10">
        <Outlet />
      </main>
    </>
  );
}

/**
 * `/` lands on a page that arrives as its own chunk, and a chunk can fail to
 * arrive: a flaky network, a proxy, or a deploy that replaced the hashed file
 * under an open tab. Without this the rejected import unmounts everything and
 * the root URL is a blank page. With it, the visitor goes straight to the work
 * screens, which is where `/` led before the entry page existed.
 */
class EntryPageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <Navigate to="/deliveries" replace /> : this.props.children;
  }
}
