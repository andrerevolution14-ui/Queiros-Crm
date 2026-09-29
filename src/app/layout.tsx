import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CRMShell } from "@/components/layout/crm-shell";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt"
      className={`${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f8fafc] text-[#0f172a] flex flex-col font-sans selection:bg-[#ea580c]/20 selection:text-[#ea580c]">
        <CRMShell>{children}</CRMShell>
      </body>
    </html>
  );
}
