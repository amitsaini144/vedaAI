import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh w-full gap-2 overflow-hidden bg-[#f7f6f4] p-2 lg:gap-3 lg:p-3">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-hidden lg:gap-3">
        <TopBar />
        <main className="min-h-0 flex-1 overflow-auto p-2">{children}</main>
      </div>
    </div>
  );
}
