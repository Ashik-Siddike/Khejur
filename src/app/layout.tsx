import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Alegreya, Aref_Ruqaa, Readex_Pro, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";

/**
 * LOCAL DEV DISPLAY FONT — DEMO / PERSONAL USE ONLY
 * Source: C:\Users\ashik\Downloads\Compressed\ramadhan_mubarok\RamadhanMubarok-Regular.otf
 * ACTION REQUIRED BEFORE PUBLIC LAUNCH: Purchase commercial license from Silverdav
 * (silverdav.com / creativefabrica.com/designer/silverdav / myfonts.com/foundry/silverdav),
 * OR swap --font-display to a SIL-OFL Google Font (e.g. El Messiri / Lalezar / Reem Kufi).
 */
const displayFont = localFont({
  src: "./fonts/RamadhanMubarok-Regular.otf",
  variable: "--font-display",
  display: "swap",
  weight: "400",
});

const editorialSerif = Alegreya({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const arabicCalligraphy = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const uiSans = Readex_Pro({
  subsets: ["latin", "arabic"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const banglaFont = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bangla",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Muslim Corner — From Dawn Palm to Maghrib Iftar",
  description:
    "A sensory storytelling flagship celebrating authentic Arabian dates (Phoenix dactylifera): interactive 3D ripening & cutaway anatomy, desert oasis terroir, sacred heritage, and curated collections.",
};

export const viewport: Viewport = {
  themeColor: "#EDE3D0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-atmosphere="dawn"
      className={`${displayFont.variable} ${editorialSerif.variable} ${arabicCalligraphy.variable} ${uiSans.variable} ${banglaFont.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased" suppressHydrationWarning>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
