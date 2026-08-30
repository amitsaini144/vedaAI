"use client";

import Image from "next/image";
import {
  ClipboardList,
  FileText,
  GraduationCap,
  History,
  LayoutGrid,
  PanelLeft,
  School,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

export const NAV_ITEMS = [
  { label: "Home", icon: LayoutGrid, kind: "home" as const },
  { label: "My Classroom", icon: GraduationCap, kind: "inert" as const },
  { label: "Assignments", icon: FileText, kind: "inert" as const },
  { label: "Exams", icon: ClipboardList, kind: "exams" as const },
  { label: "My Library", icon: History, kind: "inert" as const },
];

export type NavItemProps = (typeof NAV_ITEMS)[number] & {
  collapsed: boolean;
  active: boolean;
  onClick: () => void;
};

export function NavItem({ label, icon: Icon, kind, collapsed, active, onClick }: NavItemProps) {
  const itemClass = cn(
    "flex items-center gap-3 rounded-lg text-sm font-medium",
    collapsed ? "h-9 w-9 justify-center" : "px-3 py-2"
  );

  if (kind === "inert") {
    return (
      <div
        title={collapsed ? label : undefined}
        className={cn(itemClass, "text-muted-foreground/50")}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {!collapsed && label}
      </div>
    );
  }

  return (
    <button
      type="button"
      title={collapsed ? label : undefined}
      onClick={onClick}
      className={cn(
        itemClass,
        "cursor-pointer",
        active
          ? "bg-orange-50 text-orange-600 hover:bg-orange-100"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && label}
    </button>
  );
}

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const activeNav = useAppStore((s) => s.activeNav);
  const goHome = useAppStore((s) => s.goHome);
  const goToExams = useAppStore((s) => s.goToExams);

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col rounded-2xl border border-border bg-white p-3 shadow-sm transition-[width] duration-150 lg:flex",
        collapsed ? "w-[72px] items-center" : "w-64 p-4"
      )}
    >
      <div className={cn("flex items-center pb-6", collapsed ? "flex-col gap-2" : "gap-2 px-1")}>
        <Image src="/logo.png" alt="VedaAI" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
        {!collapsed && <span className="flex-1 text-base font-bold text-foreground">VedaAI</span>}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={collapsed}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <PanelLeft className="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        title="AI Teacher's Toolkit"
        style={{
          background:
            "linear-gradient(#272727, #272727) padding-box, linear-gradient(90deg, #272727 0%, #FF7950 50%, #C0350A 100%) border-box",
          border: "2px solid transparent",
        }}
        className={cn(
          "mb-6 flex items-center justify-center gap-2 rounded-full font-semibold text-white shadow-[0_0_0_4px_rgba(249,115,22,0.15)]",
          collapsed ? "h-9 w-9 shrink-0" : "px-4 py-2 text-sm"
        )}
      >
        <Image src="/StartAI.png" alt="" width={16} height={16} className="h-4 w-4 shrink-0" />
        {!collapsed && "AI Teacher's Toolkit"}
      </button>

      <nav className={cn("flex flex-1 flex-col gap-1", collapsed && "w-full items-center")}>
        {NAV_ITEMS.map((item) => {
          const active = item.kind === "home" ? activeNav === "home" : activeNav === "exams";
          const onClick = item.kind === "home" ? goHome : goToExams;
          return (
            <NavItem
              key={item.label}
              {...item}
              collapsed={collapsed}
              active={active}
              onClick={onClick}
            />
          );
        })}
      </nav>

      <div
        title={collapsed ? "Settings" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-lg text-sm font-medium text-muted-foreground",
          collapsed ? "h-9 w-9 justify-center" : "px-3 py-2"
        )}
      >
        <Settings className="h-4 w-4 shrink-0" />
        {!collapsed && "Settings"}
      </div>

      <div
        title={collapsed ? "Delhi Public School — Bokaro Steel City" : undefined}
        className={cn(
          "mt-3 flex items-center gap-3 rounded-xl border border-border",
          collapsed ? "h-11 w-11 justify-center p-0" : "p-3"
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <School className="h-4 w-4" />
        </span>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">Delhi Public School</p>
            <p className="truncate text-xs text-muted-foreground">Bokaro Steel City</p>
          </div>
        )}
      </div>
    </aside>
  );
}
