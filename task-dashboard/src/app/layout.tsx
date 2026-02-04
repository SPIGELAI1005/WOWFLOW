import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { FilterProvider } from "@/context/FilterContext";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CO:FE(X) // OpenClaw Task Dashboard for George",
  description: "Tasks board + Eisenhower matrix + Gantt chart",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body>
        <div className="bg-animation" aria-hidden>
          <div className="bg-layer bg-layer--steam" />
          <div className="bg-layer bg-layer--coffee" />
          <div className="bg-layer bg-layer--agent" />
          <div className="bg-layer bg-layer--pulse" />
        </div>
        <div className="app-content">
          <FilterProvider>
            <AppShell>{children}</AppShell>
          </FilterProvider>
        </div>
      </body>
    </html>
  );
}
