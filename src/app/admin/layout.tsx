import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

// Makes the admin installable on a phone ("Add to Home Screen"), which iPhone needs for notifications.
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Erden's Admin", statusBarStyle: "black" },
  icons: { apple: "/admin-apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0a0806" };

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return children;
}
