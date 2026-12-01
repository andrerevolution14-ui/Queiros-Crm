import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { CRMShell } from "@/components/layout/crm-shell";
import { getBusinesses, getTasks, getEvents, getNotes } from "@/lib/db-service";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Centenário — Private Equity & Real Estate | CRM",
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
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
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
      <body suppressHydrationWarning className="min-h-full bg-[#f8fafc] text-[#0f172a] flex flex-col font-sans selection:bg-[#1f4e8c]/20 selection:text-[#1f4e8c]">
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
