import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
// import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-body",
  display: "swap",
});

// src/app/layout.tsx
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://invitation-rsvp-eta.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AsuFran Studio AI",
  description: "Invitaciones digitales, páginas web y automatización con IA.",
  openGraph: {
    title: "AsuFran Studio AI",
    description: "Invitaciones digitales, páginas web y automatización con IA.",
    type: "website",
    locale: "es_MX",
    siteName: "AsuFran Studio AI",
  },
  twitter: {
    card: "summary",
    title: "AsuFran Studio AI",
    description: "Invitaciones digitales, páginas web y automatización con IA.",
  },
};

export const viewport: Viewport = {
  themeColor: "#F8F4EC",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${display.variable} ${body.variable}`}>
      <body className="font-body">{children}</body>
    </html>
  );
}
