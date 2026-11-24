"use client";

import { ArrowDown } from "lucide-react";
import { COURSE } from "@/lib/curso";
import { useCountdown } from "@/lib/useCountdown";

export function CursoHero() {
  const c = useCountdown(COURSE.datetime);
  const units = [
    { label: "Días", value: c.days },
    { label: "Horas", value: c.hours },
    { label: "Min", value: c.minutes },
    { label: "Seg", value: c.seconds },
  ];

  return (
    <header className="relative overflow-hidden bg-white px-6 pb-20 pt-14 text-center md:pb-28 md:pt-24">
      {/* Manchas de color inspiradas en el cartel */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#FBE9CC] opacity-80 blur-2xl md:h-96 md:w-96" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-0 h-64 w-64 rounded-full bg-[#D6ECF6] opacity-90 blur-2xl md:h-96 md:w-96" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/2 h-60 w-[120%] -translate-x-1/2 rounded-[100%] bg-[#FBD9E8] opacity-70 blur-3xl" />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center">
        <div className="rounded-2xl bg-[#2BA6A0] px-6 py-2.5 text-white shadow-sm">
          <p className="text-lg font-extrabold tracking-tight md:text-2xl">LA {COURSE.organizer}</p>
          <p className="-mt-0.5 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-white/85">
            {COURSE.organizerPlace}
          </p>
        </div>

        <p className="mt-5 text-base font-semibold text-[#1B2B5E] md:text-lg">Te invita al</p>
        <p className="mt-2 rounded-full bg-[#2BA6A0]/15 px-5 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#1F8580]">
          {COURSE.kind}
        </p>

        <h1 className="mt-8 text-[2.7rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">
          <span className="block text-[#1B2B5E]">{COURSE.titleTop}</span>
          <span className="block text-[#2BA6A0]">{COURSE.titleBottom}</span>
        </h1>

        <p className="mt-6 max-w-xl text-lg font-semibold leading-snug text-[#1B2B5E]/85 md:text-xl">
          {COURSE.subtitle}
        </p>

        <div className="mt-10 flex flex-col items-center gap-1 text-[#1B2B5E]">
          <p className="text-xl font-extrabold md:text-2xl">{COURSE.dateLabel}</p>
          <p className="text-base font-semibold text-[#1F8580]">{COURSE.timeLabel}</p>
        </div>

        {c.valid ? (
          <div className="mt-8" role="timer" aria-label="Cuenta regresiva">
            {c.finished ? (
              <p className="text-xl font-bold text-[#2BA6A0]">¡Hoy es el curso!</p>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {units.map((u) => (
                  <div
                    key={u.label}
                    className="min-w-[4.2rem] rounded-2xl border border-[#2BA6A0]/25 bg-white/90 px-2 py-3 shadow-sm sm:min-w-[5.5rem] sm:py-4"
                  >
                    <p className="text-3xl font-extrabold tabular-nums text-[#1B2B5E] sm:text-4xl">
                      {c.ready ? String(u.value).padStart(2, "0") : "--"}
                    </p>
                    <p className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-[#1F8580]">
                      {u.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <a
          href="#registro"
          className="mt-10 inline-flex items-center gap-2 rounded-full bg-[#1B2B5E] px-8 py-4 text-sm font-bold uppercase tracking-[0.12em] text-white shadow-md transition hover:bg-[#2BA6A0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2BA6A0]"
        >
          Confirma tu asistencia
          <ArrowDown size={16} aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}
