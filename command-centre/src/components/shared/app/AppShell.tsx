import type { ReactNode } from "react";

interface AppShellProps {
  header: ReactNode;
  dock: ReactNode;
  children: ReactNode;
}

function AppShell({ header, dock, children }: AppShellProps) {
  return (
    <div
      className="min-h-dvh w-full flex flex-col justify-between overflow-x-hidden"
      style={{
        background:
          "radial-gradient(1200px 500px at 15% 0%, rgba(37, 99, 235, 0.08), transparent 65%), radial-gradient(1000px 420px at 85% 0%, rgba(139, 92, 246, 0.07), transparent 60%), #EEF3F9",
      }}
    >
      {header}

      <main className="cc-container flex-1 pt-4">
        {children}
      </main>

      {dock}
    </div>
  );
}

export default AppShell;
