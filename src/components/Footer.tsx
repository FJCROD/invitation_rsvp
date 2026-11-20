import { Reveal } from "./Reveal";
import { Decor } from "./Decor";
import { getDateParts } from "@/lib/utils";
import type { WeddingSettings } from "@/lib/types";

export function Footer({ settings }: { settings: WeddingSettings }) {
  const { dd, mm, yyyy } = getDateParts(settings.event_datetime, settings.timezone);
  return (
    <footer className="bg-champagne px-6 pb-28 pt-20 text-center md:pb-24">
      {/* Fuera de <Reveal> a propósito: así el blend multiply funde el fondo blanco */}
      <Decor n={3} sizes="(min-width: 768px) 208px, 160px" className="mx-auto mb-4 w-40 md:w-52" />
      <Reveal className="mx-auto max-w-xl">
        <p className="font-display text-xl font-light italic leading-relaxed text-coffee md:text-2xl">
          {settings.closing_message}
        </p>
        <div className="mx-auto my-10 h-px w-16 bg-sand" />
        <p className="font-display text-5xl font-light italic tracking-wide text-coffee">{settings.monogram}</p>
        <p className="mt-4 text-[0.68rem] uppercase tracking-editorial text-taupe">
          {dd} · {mm} · {yyyy}
        </p>
      </Reveal>
    </footer>
  );
}
