import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./self-hosted-fonts.css";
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
      className={displayFont.variable}
      suppressHydrationWarning
    >
      <body className="antialiased" suppressHydrationWarning>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
