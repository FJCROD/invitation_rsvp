import { CalendarDays, Clock, MapPin } from "lucide-react";
import { COURSE } from "@/lib/curso";

export function CursoDetails() {
  const cards = [
    {
      icon: <CalendarDays size={26} aria-hidden="true" />,
      label: "Fecha",
      main: COURSE.dateLabel,
      sub: COURSE.weekdayLabel,
    },
    {
      icon: <Clock size={26} aria-hidden="true" />,
      label: "Hora",
      main: COURSE.timeLabel,
      sub: COURSE.registrationNote,
    },
    {
      icon: <MapPin size={26} aria-hidden="true" />,
      label: "Lugar",
      main: COURSE.venueName,
      sub: "",
    },
  ];

  return (
    <section className="bg-white px-6 py-16 md:py-20" aria-label="Detalles del curso">
      <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-3 md:gap-6">
        {cards.map((c) => (
          <article
            key={c.label}
            className="flex flex-col items-center rounded-3xl border border-[#2BA6A0]/30 bg-white px-6 py-8 text-center shadow-sm"
          >
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2BA6A0]/12 text-[#2BA6A0]">
              {c.icon}
            </span>
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-[#1F8580]">{c.label}</p>
            <p className="mt-2 text-xl font-extrabold leading-tight text-[#1B2B5E]">{c.main}</p>
            {c.sub ? <p className="mt-2 text-sm font-medium text-[#1B2B5E]/70">{c.sub}</p> : null}
            {c.label === "Lugar" && COURSE.venueMapsUrl ? (
              <a
                href={COURSE.venueMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#1B2B5E] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#1B2B5E] transition hover:bg-[#1B2B5E] hover:text-white"
              >
                <MapPin size={14} aria-hidden="true" />
                Ver en Google Maps
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
