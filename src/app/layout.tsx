import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Mono, Instrument_Sans, Noto_Sans_Bengali } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});
const instrument = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
});
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
});

// Bangla text and the Taka sign (৳) fall back to Noto Sans Bengali.
const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
});

export const metadata: Metadata = {
  title: { default: "Pawly Admin", template: "%s · Pawly Admin" },
  description: "The web panel for Pawly's operations, finance, support and content teams.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${bricolage.variable} ${instrument.variable} ${dmMono.variable} ${notoBengali.variable}`}
    >
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
