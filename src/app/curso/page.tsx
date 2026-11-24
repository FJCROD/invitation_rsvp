import { CursoHero } from "@/components/curso/CursoHero";
import { CursoDetails } from "@/components/curso/CursoDetails";
import { CursoSpeaker } from "@/components/curso/CursoSpeaker";
import { CursoForm } from "@/components/curso/CursoForm";
import { Reveal } from "@/components/Reveal";
import { COURSE } from "@/lib/curso";

export default function CursoPage() {
  return (
    <main>
      <CursoHero />
      <CursoDetails />
      <CursoSpeaker />

      <section id="registro" className="scroll-mt-4 bg-white px-6 py-20 md:py-28" aria-label="Confirmación de asistencia">
        <div className="mx-auto max-w-xl">
          <Reveal className="mb-10 text-center">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.25em] text-[#1F8580]">Registro</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#1B2B5E] md:text-4xl">
              Confirma tu asistencia
            </h2>
            <p className="mt-4 text-[0.95rem] leading-relaxed text-[#1B2B5E]/75">
              Llena tus datos y envía tu confirmación por WhatsApp. {COURSE.registrationNote}
            </p>
          </Reveal>
          <CursoForm />
        </div>
      </section>

      <footer className="bg-[#1B2B5E] px-6 py-12 text-center text-white">
        <p className="text-lg font-extrabold">{COURSE.organizer}</p>
        <p className="mt-1 text-xs font-medium uppercase tracking-[0.2em] text-white/70">{COURSE.organizerPlace}</p>
        <p className="mt-6 text-sm text-white/80">
          {COURSE.dateLabel} · {COURSE.timeLabel} · {COURSE.venueName}
        </p>
      </footer>
    </main>
  );
}
