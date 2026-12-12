"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCRM, ActiveTab } from "./crm-shell";
import { LayoutDashboard, CheckSquare, Calendar, FileText, GraduationCap, FileSpreadsheet, FolderKanban, Target, TrendingUp, Globe, Sparkles, FolderLock } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  tab: ActiveTab;
  href: string;
  label: string;
  icon: any;
}

const navItems: NavItem[] = [
  { tab: "dashboard", href: "/", label: "Início", icon: LayoutDashboard },
  { tab: "situacoes", href: "/situacoes", label: "Situações", icon: FolderKanban },
  { tab: "tasks", href: "/tasks", label: "Tarefas", icon: CheckSquare },
  { tab: "estudar", href: "/estudar", label: "Estudar", icon: GraduationCap },
  { tab: "folhas", href: "/folhas", label: "Folhas", icon: FileSpreadsheet },
  { tab: "websites", href: "/websites", label: "Sites", icon: Globe },
  { tab: "calendar", href: "/calendar", label: "Agenda", icon: Calendar },
  { tab: "goals", href: "/goals", label: "Metas", icon: Target },
  { tab: "finances", href: "/finances", label: "Lucro", icon: TrendingUp },
  { tab: "vindouros", href: "/vindouros", label: "Vindouros", icon: Sparkles },
  { tab: "notes", href: "/notes", label: "Notas", icon: FileText },
  { tab: "documents", href: "/documents", label: "Docs", icon: FolderLock },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const { activeTab, previewTab } = useCRM();

  return (
    <nav
      className="mobile-glass-bar lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 flex items-center justify-around pointer-events-auto"
      style={{
        background: "rgba(255, 255, 255, 0.97)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        borderTop: "1px solid #e2e8f0",
        boxShadow: "0 -2px 12px rgba(0, 0, 0, 0.06)",
        paddingBottom: "max(env(safe-area-inset-bottom, 0px), 6px)",
        height: "calc(3.85rem + max(env(safe-area-inset-bottom, 0px), 6px))",
      }}
    >
      {navItems.map((item) => {
        const isActive = activeTab === item.tab || pathname === item.href;
        const Icon = item.icon;
        return (
          <Link
            key={item.tab}
            href={item.href}
            onClick={() => previewTab(item.tab)}
            className={cn(
              "flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-all duration-100 active:scale-90 select-none touch-manipulation cursor-pointer",
              isActive ? "text-teal-700 font-bold" : "text-slate-500 hover:text-slate-800"
            )}
          >
            <div
              className={cn(
                "p-1.5 rounded-lg transition-all",
                isActive ? "bg-teal-50 shadow-2xs" : "bg-transparent"
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5 transition-transform",
                  isActive ? "text-teal-700 scale-105" : "text-slate-400"
                )}
              />
            </div>
            <span
              className={cn(
                "text-[10.5px] tracking-tight leading-tight",
                isActive ? "font-bold text-teal-800" : "font-medium text-slate-500"
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
