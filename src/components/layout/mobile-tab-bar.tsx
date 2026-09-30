"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LayoutDashboard, CheckSquare, Calendar, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "Tarefas", icon: CheckSquare },
  { href: "/calendar", label: "Agenda", icon: Calendar },
  { href: "/notes", label: "Notas", icon: FileText },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();

  // Instant prefetch all primary views on mount so client router has 0ms latency
  useEffect(() => {
    router.prefetch("/");
    router.prefetch("/tasks");
    router.prefetch("/calendar");
    router.prefetch("/notes");
  }, [router]);

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 flex items-center justify-around pointer-events-auto"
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
        const isActive =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onClick={() => {
              if (pathname !== item.href) {
                router.push(item.href);
              }
            }}
            className={cn(
              "flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-all duration-150 active:scale-95 select-none touch-manipulation cursor-pointer",
              isActive ? "text-teal-700" : "text-slate-500 hover:text-slate-800"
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
