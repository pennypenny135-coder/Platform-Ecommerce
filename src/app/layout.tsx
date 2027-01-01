import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/theme-toggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "電商運營工作台 — 活動中心",
  description: "全渠道經營 · 精細化運營 · 數據驅動增長｜活動中心 Dashboard",
};

const THEME_BOOTSTRAP = `(function(){try{var v=localStorage.getItem('ecom-theme-v1')||'system';var d=v==='dark'||(v==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant-HK" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="bg-slate-50 font-sans text-slate-900 antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
