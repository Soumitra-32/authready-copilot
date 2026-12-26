import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { SiteHeader, SiteFooter } from "@/components/Shell";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex", display: "swap" });
export const metadata: Metadata = {
  title: { default: "AuthReady: complete prior authorization requests", template: "%s | AuthReady" },
  description: "AuthReady helps prior authorization staff at small orthopedic clinics send complete, evidence-backed insurance requests the first time. Demo with synthetic data.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B5563" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plex.variable} data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:block focus:p-3">Skip to content</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
