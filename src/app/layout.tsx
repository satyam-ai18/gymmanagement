import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ForgePersistentShell } from "@/components/ui/ForgePersistentShell";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "GymOS — Multi-Gym 3D Operating System",
  description:
    "Multi-tenant gym management platform: memberships, plans, trainers, attendance, billing, and real-time Web Push notifications.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/assets/icons/gymos-mark.svg",
    apple: "/assets/icons/gymos-mark.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GymOS",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--bg)] text-[var(--fg)] selection:bg-[var(--acc)] selection:text-[var(--acc-fg)]">
        <ForgePersistentShell>{children}</ForgePersistentShell>
      </body>
    </html>
  );
}
