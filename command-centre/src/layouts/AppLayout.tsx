import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";

import AppShell from "@/components/shared/app/AppShell";
import AppHeader from "@/components/shared/app/AppHeader";
import ApplicationsDock from "@/components/shared/app/ApplicationsDock";
import PageTransition from "@/components/shared/page/PageTransition";
import Loading from "@/components/shared/Loading";

export default function AppLayout() {
  const location = useLocation();

  return (
    <AppShell header={<AppHeader />} dock={<ApplicationsDock />}>
      <PageTransition key={location.pathname}>
        <Suspense fallback={<Loading variant="page" label="Loading page..." />}>
          <Outlet />
        </Suspense>
      </PageTransition>
    </AppShell>
  );
}
