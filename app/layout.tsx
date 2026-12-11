import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Star Traitors — Trahison dans l'espace",
  description: "Jeu de déduction sociale spatial : équipage, imposteurs, tâches, sabotages et réunions. Solo avec bots ou en ligne.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-[#05060f] text-white antialiased">{children}</body>
    </html>
  );
}
