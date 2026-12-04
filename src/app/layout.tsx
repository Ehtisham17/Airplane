import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VECTRA OCC — Integrated Airline Disruption & Crew Recovery Platform",
  description:
    "Joint Time-Space Network optimization for aircraft rotations, FAA Part 117 / EASA FTL crew legality, and closed-loop passenger re-accommodation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#06090F] text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
