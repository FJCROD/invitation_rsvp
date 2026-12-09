import { STUDIO } from "@/lib/studio";

const NAV = [
  { href: "#servicios", label: "Servicios" },
  { href: "#ejemplos", label: "Ejemplos" },
  { href: "#paquetes", label: "Paquetes" },
  { href: "#contacto", label: "Contacto" },
];

export function StudioHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-[#FAFAF8]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <a href="#inicio" className="text-lg font-bold tracking-tight" aria-label={`${STUDIO.name}, inicio`}>
          {STUDIO.nameMain}
          <span className="ml-1.5 bg-gradient-to-r from-[#6D5EF5] to-[#14B8A6] bg-clip-text text-transparent">
            {STUDIO.nameAccent}
          </span>
        </a>

        <nav className="flex items-center gap-2 sm:gap-6" aria-label="Principal">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="hidden text-sm font-medium text-[#12151C]/70 transition hover:text-[#12151C] sm:inline"
            >
              {n.label}
            </a>
          ))}
          <a
            href="#contacto"
            className="rounded-full bg-[#12151C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D5EF5]"
          >
            Contáctanos
          </a>
        </nav>
      </div>
    </header>
  );
}
