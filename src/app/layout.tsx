import type { Metadata, Viewport } from "next";
import { MedievalSharp, Montserrat, Outfit } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

// Rune-like display face for headings, close to the logo's lettering.
const rune = MedievalSharp({
  variable: "--font-medieval",
  subsets: ["latin", "latin-ext"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Erdens Kebab — Monor | Online rendelés",
  description: "Kebab tál, dürüm, pita, falafel és baklava Monoron. Rendelj online házhozszállítással vagy személyes átvétellel.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hu" className={`${montserrat.variable} ${outfit.variable} ${rune.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
