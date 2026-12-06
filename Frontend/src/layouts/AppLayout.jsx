import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const location = useLocation();

  // Close mobile sidebar after navigating.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling while mobile sidebar is open.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleToggleCollapse = () => setCollapsed((previous) => !previous);

  return (
    <div className="min-h-screen bg-[var(--tf-bg)]">
      {/* Sidebar */}
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      {/* Main application area – padding glides when the rail collapses */}
      <div
        className={`min-h-screen min-w-0 transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-[264px]"
        }`}
      >
        <Navbar onMenuClick={() => setMobileOpen(true)} />

        {/* Page content – re-animates on every route change */}
        <main className="min-h-[calc(100vh-76px)] px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          <div key={location.pathname} className="tf-page tf-page-enter">
            <Outlet />
          </div>
        </main>

        {/* Footer */}
        <footer className="tf-anim-fade border-t border-[var(--tf-border)] px-6 py-4 lg:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-2 text-[11px] text-[var(--tf-muted)] sm:flex-row">
            <p>© {new Date().getFullYear()} TeamFlow. All rights reserved.</p>
            <p>Built for better teamwork and productivity.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
