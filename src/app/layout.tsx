import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CRMShell } from "@/components/layout/crm-shell";
import { getBusinesses, getTasks, getEvents, getNotes } from "@/lib/db-service";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";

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
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value)
  );

  const [businesses, tasks, events, notes] = isAuthenticated
    ? await Promise.all([
        getBusinesses().catch(() => []),
        getTasks().catch(() => []),
        getEvents().catch(() => []),
        getNotes().catch(() => []),
      ])
    : [[], [], [], []];

  return (
    <html
      lang="pt"
      suppressHydrationWarning
      className={`${jakarta.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var t = localStorage.getItem('crm-theme');
                if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch(e) {}
            })();`,
          }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full bg-[#f8fafc] text-[#0f172a] flex flex-col font-sans selection:bg-[#0d9488]/20 selection:text-[#0d9488]">
        <CRMShell
          initialBusinesses={businesses}
          initialTasks={tasks}
          initialEvents={events}
          initialNotes={notes}
        >
          {children}
        </CRMShell>
      </body>
    </html>
  );
}
