import type { Metadata, Viewport } from "next";
import { SessionProviderWrapper } from "@/components/session-provider";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "Naie — good hair days start here",
  description: "Find your next great salon. Book a chair in a few taps.",
  applicationName: "Naie",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Naie", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#f8f6f1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <SessionProviderWrapper>
      <html lang="en-IN">
        <body>
          <PwaRegister />
          {children}
        </body>
      </html>
    </SessionProviderWrapper>
  );
}
