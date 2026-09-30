import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CRMShell } from "@/components/layout/crm-shell";
import { getBusinesses, getTasks, getEvents, getNotes } from "@/lib/db-service";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Centenario — Private Equity & Real Estate | Life & Business CRM",
  description:
    "Plataforma executiva para controle de negócios, gestão de tarefas prioritárias, produtividade semanal e agenda integrada.",
  icons: {
    icon: [
      { url: "/icon.png" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [businesses, tasks, events, notes] = await Promise.all([
    getBusinesses().catch(() => []),
    getTasks().catch(() => []),
    getEvents().catch(() => []),
    getNotes().catch(() => []),
  ]);

  const rawDate = new Intl.DateTimeFormat("pt-PT", {
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const currentDateStr = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  return (
    <html
      lang="pt"
      suppressHydrationWarning
      className={`${jakarta.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full bg-[#f8fafc] text-[#0f172a] flex flex-col font-sans selection:bg-[#0d9488]/20 selection:text-[#0d9488]">
        <CRMShell
          initialBusinesses={businesses}
          initialTasks={tasks}
          initialEvents={events}
          initialNotes={notes}
          currentDateStr={currentDateStr}
        >
          {children}
        </CRMShell>
      </body>
    </html>
  );
}
