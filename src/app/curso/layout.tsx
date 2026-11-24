import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-curso",
  display: "swap",
});

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://invitation-rsvp-eta.vercel.app";

const title = "Del diagnóstico a la práctica · Curso-taller USAER 52";
const description =
  "Estrategias para la inclusión, el aprendizaje y la regulación conductual en el aula. 2 de diciembre de 2026, Teatro Municipal de Zimatlán. Confirma tu asistencia.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: {
    title,
    description,
    type: "website",
    locale: "es_MX",
    images: [{ url: "/curso/flyer.jpg", width: 935, height: 1210, alt: "Cartel del curso-taller" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
};

export default function CursoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${font.variable} min-h-screen bg-white text-[#1B2B5E] antialiased`}
      style={{ fontFamily: "var(--font-curso), system-ui, sans-serif" }}
    >
      {children}
    </div>
  );
}
