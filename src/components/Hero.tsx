"use client";

import { motion } from "framer-motion";
import { Decor } from "./Decor";
import { useCountdown } from "@/lib/useCountdown";
import { getDateParts } from "@/lib/utils";
import type { WeddingSettings } from "@/lib/types";

export function Hero({ settings }: { settings: WeddingSettings }) {
  const { dd, mm, yyyy, long } = getDateParts(settings.event_datetime, settings.timezone);
  const c = useCountdown(settings.event_datetime);

  const units = [
    { label: "Días", value: c.days },
    { label: "Horas", value: c.hours },
    { label: "Minutos", value: c.minutes },
    { label: "Segundos", value: c.seconds },
  ];

  return (
    <header className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-ivory px-6 py-20 text-center">
      <Decor
        n={1}
        fade
        priority
        sizes="(min-width: 1024px) 320px, (min-width: 640px) 208px, 144px"
        className="absolute -left-3 -top-2 w-36 sm:w-52 lg:w-80"
      />
      <Decor
        n={4}
        flip
        priority
        sizes="(min-width: 1024px) 384px, (min-width: 640px) 256px, 192px"
        className="absolute -bottom-1 -right-2 w-48 sm:w-64 lg:w-96"
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        <p className="eyebrow mb-8 md:mb-10">{settings.cover_phrase}</p>

        <h1 className="font-display font-light leading-[0.95] tracking-wideish text-coffee text-[3.4rem] sm:text-7xl md:text-[7rem]">
          <span className="block">{settings.partner_one}</span>
          <span className="my-3 block text-[0.45em] italic text-olive md:my-5">&amp;</span>
          <span className="block">{settings.partner_two}</span>
        </h1>

        <div className="my-10 h-px w-20 bg-sand md:my-12" />

        <p
          className="font-display text-3xl font-light tracking-editorial text-coffee md:text-4xl"
          aria-label={long}
        >
          {dd} · {mm} · {yyyy}
        </p>
        {long ? (
          <p className="mt-3 text-[0.7rem] uppercase tracking-wideish text-taupe first-letter:uppercase">
            {long}
          </p>
        ) : null}

        {c.valid ? (
          <div className="mt-12 md:mt-16" role="timer" aria-label="Cuenta regresiva">
            {c.finished ? (
              <p className="font-display text-2xl italic text-olive">¡Hoy es el gran día!</p>
            ) : (
              <div className="grid grid-cols-4 divide-x divide-sand border-y border-sand">
                {units.map((u) => (
                  <div key={u.label} className="min-w-[4.5rem] px-3 py-5 sm:min-w-[6rem] md:min-w-[7.5rem] md:px-6">
                    <p className="font-display text-4xl font-light tabular-nums text-coffee md:text-5xl">
                      {c.ready ? String(u.value).padStart(2, "0") : "--"}
                    </p>
                    <p className="mt-2 text-[0.58rem] uppercase tracking-wideish text-taupe md:text-[0.62rem]">
                      {u.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </motion.div>

      <motion.a
        href="#lugares"
        aria-label="Bajar a los detalles"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        className="absolute bottom-6 z-10 flex flex-col items-center gap-2 text-taupe"
      >
        <span className="text-[0.58rem] uppercase tracking-editorial">Desliza</span>
        <span className="h-8 w-px bg-sand" />
      </motion.a>
    </header>
  );
}
