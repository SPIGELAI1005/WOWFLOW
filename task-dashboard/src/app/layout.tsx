import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "COFE Task Dashboard",
  description: "Tasks board + Eisenhower matrix + (optional) Gantt",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
