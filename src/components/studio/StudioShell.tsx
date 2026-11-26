import { Space_Grotesk } from "next/font/google";

const font = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-studio",
  display: "swap",
});

/** Envuelve la página principal con su propia tipografía y fondo. */
export function StudioShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${font.variable} flex min-h-screen flex-col bg-[#FAFAF8] text-[#12151C] antialiased`}
      style={{ fontFamily: "var(--font-studio), system-ui, sans-serif" }}
    >
      {children}
    </div>
  );
}
