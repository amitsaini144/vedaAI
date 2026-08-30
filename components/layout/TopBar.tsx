"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowLeft, Bell, ChevronDown, ClipboardList, CircleHelp, LayoutGrid, Menu } from "lucide-react";
import { useAppStore } from "@/lib/store";
import type { Screen, UploadedDoc } from "@/lib/store";
import { MobileNavDrawer } from "./MobileNavDrawer";

function titleFor(screen: Screen, questionPaper: UploadedDoc | null): string {
  if (screen === "home") return "Home";
  if (screen === "mapping") return questionPaper?.fileName ?? "Exam";
  return "Exams";
}

export function TopBar() {
  const screen = useAppStore((s) => s.screen);
  const goHome = useAppStore((s) => s.goHome);
  const questionPaper = useAppStore((s) => s.questionPaper);
  const [navOpen, setNavOpen] = useState(false);

  const isHome = screen === "home";
  const TitleIcon = isHome ? LayoutGrid : ClipboardList;
  const title = titleFor(screen, questionPaper);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between rounded-2xl border border-border bg-white px-4 shadow-sm lg:px-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <button
          type="button"
          onClick={() => goHome()}
          disabled={screen === "home" || screen === "extracting"}
          aria-label="Back to Home"
          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 lg:hidden">
          <Image src="/logo.png" alt="VedaAI" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
          <span className="text-base font-bold text-foreground">VedaAI</span>
        </div>
        <TitleIcon className="hidden h-4 w-4 lg:block" />
        <span className="hidden font-medium text-foreground lg:block">{title}</span>
      </div>

      <div className="flex items-center gap-3">
        <CircleHelp className="hidden h-4 w-4 text-muted-foreground sm:block" />
        <div className="relative">
          <Bell className="h-4 w-4 text-muted-foreground" />
          <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-orange-500" />
        </div>
        <Image
          src="/single-star.png"
          alt=""
          width={16}
          height={16}
          className="hidden h-4 w-4 sm:block"
        />
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-panel-header text-xs font-semibold text-panel-header-foreground">
            M
          </span>
          <span className="hidden text-sm font-medium text-foreground md:block">
            Madhur Rastogi
          </span>
          <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground md:block" />
        </div>
        <button
          type="button"
          onClick={() => setNavOpen(true)}
          aria-label="Open menu"
          className="flex h-7 w-7 items-center justify-center rounded-full text-foreground hover:bg-muted lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <MobileNavDrawer open={navOpen} onOpenChange={setNavOpen} />
    </header>
  );
}
