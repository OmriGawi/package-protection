import { useRef } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import { StampInk } from "./components/StampInk";
import { CreateDeliveryPage } from "./pages/CreateDeliveryPage";
import { DeliveriesPage } from "./pages/DeliveriesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DeliveryPackagesPage } from "./pages/DeliveryPackagesPage";
import { usePageTransition } from "./lib/useMotion";

export default function App() {
  // Wraps the routes rather than sitting on <main>, so the skip link's target
  // never moves and never carries a transform.
  const page = useRef<HTMLDivElement>(null);
  // The page being left is rendered for the 220ms it takes to step aside, so
  // <Routes> is given the location to show rather than reading the live one.
  const { shown, leaving } = usePageTransition(useLocation(), page);

  return (
    <div dir="rtl" className="min-h-screen">
      {/* First stop for a keyboard user on every page, so the header's links
          are not a toll paid before reaching the table. Hidden until focused. */}
      <a href="#main" className="sr-only skip-link">
        דילוג לתוכן הראשי
      </a>
      <StampInk />
      <AppHeader />
      <main id="main" aria-label="תוכן ראשי" className="max-w-7xl mx-auto px-8 py-10">
        <div ref={page} inert={leaving}>
          <Routes location={shown}>
            <Route path="/" element={<Navigate to="/deliveries" replace />} />
            <Route path="/deliveries" element={<DeliveriesPage />} />
            <Route path="/deliveries/new" element={<CreateDeliveryPage />} />
            <Route path="/deliveries/:id" element={<DeliveryPackagesPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
