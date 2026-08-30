"use client";

import Image from "next/image";
import { School, Settings, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAppStore } from "@/lib/store";
import { NAV_ITEMS, NavItem } from "./Sidebar";

export function MobileNavDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const activeNav = useAppStore((s) => s.activeNav);
  const goHome = useAppStore((s) => s.goHome);
  const goToExams = useAppStore((s) => s.goToExams);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="top-0 left-0 h-full w-72 max-w-[80vw] translate-x-0 translate-y-0 grid-rows-[auto_auto_1fr_auto_auto] rounded-none rounded-r-2xl p-4"
      >
        <DialogTitle className="flex items-center gap-2 pr-6">
          <Image src="/logo.png" alt="VedaAI" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
          <span className="text-base font-bold text-foreground">VedaAI</span>
        </DialogTitle>

        <button
          type="button"
          title="AI Teacher's Toolkit"
          className="flex items-center justify-center gap-2 rounded-full bg-panel-header px-4 py-2 text-sm font-semibold text-panel-header-foreground shadow-[0_0_0_4px_rgba(249,115,22,0.15)]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-orange-400" />
          AI Teacher&apos;s Toolkit
        </button>

        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.kind === "home" ? activeNav === "home" : activeNav === "exams";
            const onClick = item.kind === "home" ? goHome : goToExams;
            return (
              <NavItem
                key={item.label}
                {...item}
                collapsed={false}
                active={active}
                onClick={() => {
                  onClick();
                  onOpenChange(false);
                }}
              />
            );
          })}
        </nav>

        <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground">
          <Settings className="h-4 w-4 shrink-0" />
          Settings
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <School className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">Delhi Public School</p>
            <p className="truncate text-xs text-muted-foreground">Bokaro Steel City</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
