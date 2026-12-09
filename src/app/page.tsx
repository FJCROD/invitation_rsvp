import type { Metadata } from "next";
import { ArrowRight, Bot, CalendarCheck, CheckCircle2, Globe, Mail, MessageCircle, type LucideIcon } from "lucide-react";
import { StudioShell } from "@/components/studio/StudioShell";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { StudioFooter } from "@/components/studio/StudioFooter";
import { STUDIO, type StudioIcon } from "@/lib/studio";

export const metadata: Metadata = {
  title: `${STUDIO.name} · Invitaciones digitales, web e IA`,
  description: STUDIO.subheadline,
  robots: { index: true, follow: true },
  openGraph: {
    title: STUDIO.name,
    description: STUDIO.subheadline,
    type: "website",
    locale: "es_MX",
  },
};

const ICONS: Record<StudioIcon, LucideIcon> = {
  calendar: CalendarCheck,
  check: CheckCircle2,
  globe: Globe,
  bot: Bot,
};

export default function Home() {
  const { whatsapp, email } = STUDIO.contact;
  const wa = whatsapp.replace(/\D/g, "");
  const hasWa = wa.length >= 8;
  const hasEmail = Boolean(email.trim());

  return (
    <StudioShell>
      <StudioHeader />

      <main>
        {/* Portada */}
        <section id="inicio" className="relative overflow-hidden px-6 pb-24 pt-20 md:pb-32 md:pt-28">
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-0 h-80 w-80 rounded-full bg-[#6D5EF5]/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-[#14B8A6]/20 blur-3xl" />

          <div className="relative mx-auto max-w-3xl text-center">
            <p className="mx-auto inline-block rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#12151C]/70">
              {STUDIO.name}
            </p>
            <h1 className="mt-7 text-[2.6rem] font-bold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
              {STUDIO.headline}
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[#12151C]/70">
              {STUDIO.subheadline}
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {hasWa ? (
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola, me interesa una invitación digital con ${STUDIO.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-4 text-sm font-semibold text-[#07210F] transition hover:brightness-95"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Cotizar por WhatsApp
                </a>
              ) : (
                <a
                  href="#contacto"
                  className="inline-flex items-center gap-2 rounded-full bg-[#12151C] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#6D5EF5]"
                >
                  Quiero mi proyecto
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
              <a
                href="#ejemplos"
                className="inline-flex items-center rounded-full border border-black/15 bg-white px-7 py-4 text-sm font-semibold transition hover:border-[#12151C]"
              >
                Ver ejemplos reales
              </a>
            </div>
          </div>
        </section>

        {/* Servicios */}
        <section id="servicios" className="scroll-mt-16 bg-white px-6 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6D5EF5]">Servicios</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Lo que podemos hacer por ti</h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STUDIO.services.map((s) => {
                const Icon = ICONS[s.icon as StudioIcon] ?? Globe;
                return (
                  <article key={s.title} className="rounded-3xl border border-black/8 bg-[#FAFAF8] p-7 transition hover:-translate-y-1 hover:shadow-lg">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D5EF5] to-[#14B8A6] text-white">
                      <Icon size={22} aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-bold tracking-tight">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#12151C]/70">{s.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Ejemplos reales */}
        <section id="ejemplos" className="scroll-mt-16 px-6 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6D5EF5]">Ejemplos reales</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Así se ven en vivo</h2>
              <p className="mt-4 text-[#12151C]/70">Ábrelas, navega y confirma: son páginas reales, no maquetas.</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {STUDIO.examples.map((ex) => (
                <a
                  key={ex.href}
                  href={ex.href}
                  className="group rounded-3xl border border-black/8 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#14B8A6]">{ex.tag}</p>
                  <h3 className="mt-3 text-xl font-bold tracking-tight group-hover:text-[#6D5EF5]">{ex.title}</h3>
                  <p className="mt-1 text-sm font-medium text-[#12151C]/60">{ex.date}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#12151C]/70">{ex.text}</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#12151C]">
                    Ver invitación <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Paquetes */}
        <section id="paquetes" className="scroll-mt-16 bg-white px-6 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6D5EF5]">Paquetes</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">Precios claros, sin sorpresas</h2>
              <p className="mt-4 text-[#12151C]/70">Elige el paquete y cotízalo por WhatsApp. Precios de lanzamiento.</p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {STUDIO.packages.map((pkg) => (
                <article
                  key={pkg.name}
                  className="flex flex-col rounded-3xl border border-black/8 bg-[#FAFAF8] p-7 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <h3 className="text-lg font-bold tracking-tight">{pkg.name}</h3>
                  <p className="mt-1 text-sm text-[#12151C]/60">{pkg.note}</p>
                  <p className="mt-5 text-4xl font-bold tracking-tight">
                    {pkg.price}
                    <span className="ml-1 text-base font-medium text-[#12151C]/60">MXN</span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm leading-relaxed text-[#12151C]/75">
                    {pkg.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#14B8A6]" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={
                      hasWa
                        ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hola, me interesa el paquete ${pkg.name} (${pkg.price} MXN) para mi evento.`)}`
                        : "#contacto"
                    }
                    target={hasWa ? "_blank" : undefined}
                    rel={hasWa ? "noopener noreferrer" : undefined}
                    className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#12151C] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#6D5EF5]"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    Quiero el {pkg.name}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" className="scroll-mt-16 px-6 py-20 md:py-28">
          <div className="mx-auto max-w-3xl rounded-[2rem] bg-[#12151C] px-8 py-14 text-center text-white md:px-14 md:py-16">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{STUDIO.contactTitle}</h2>
            <p className="mx-auto mt-4 max-w-md text-white/70">{STUDIO.contactText}</p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {hasWa ? (
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola, me interesa un proyecto con ${STUDIO.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-4 text-sm font-semibold text-[#07210F] transition hover:brightness-95"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  Escríbenos por WhatsApp
                </a>
              ) : null}
              {hasEmail ? (
                <a
                  href={`mailto:${email.trim()}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-4 text-sm font-semibold transition hover:bg-white hover:text-[#12151C]"
                >
                  <Mail size={18} aria-hidden="true" />
                  Enviar correo
                </a>
              ) : null}
              {!hasWa && !hasEmail ? (
                <p className="text-sm text-white/60">Pronto agregaremos nuestros datos de contacto.</p>
              ) : null}
            </div>
          </div>
        </section>
      </main>

      <StudioFooter />
    </StudioShell>
  );
}
