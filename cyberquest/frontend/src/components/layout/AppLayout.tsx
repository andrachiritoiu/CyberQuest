import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { SkipLink } from "../common/SkipLink";
import { Header } from "./Header";
import { MobileSidebar, Sidebar } from "./Sidebar";

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      <SkipLink />
      <div aria-hidden="true" className="app-shell-bg" />
      <Sidebar />
      <MobileSidebar
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />
      <div className="lg:pl-72">
        <Header onOpenSidebar={() => setMobileNavOpen(true)} />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-8"
        >
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
