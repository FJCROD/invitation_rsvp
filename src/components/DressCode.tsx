import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import { Decor } from "./Decor";
import type { WeddingSettings } from "@/lib/types";

export function DressCode({ settings }: { settings: WeddingSettings }) {
  return (
    <Section
      id="dress-code"
      decor={
        <>
          {/* Móvil y tableta: ramitas en las esquinas superiores, a los lados del título */}
          <Decor n={2} sizes="(min-width: 640px) 96px, 64px" className="absolute left-1 top-8 w-14 sm:left-6 sm:w-24 lg:hidden" />
          <Decor n={2} flip sizes="(min-width: 640px) 96px, 64px" className="absolute right-1 top-8 w-14 sm:right-6 sm:w-24 lg:hidden" />
          {/* Escritorio: a los lados de la tarjeta */}
          <div className="pointer-events-none absolute inset-y-0 left-[3%] hidden items-center lg:flex">
            <Decor n={2} sizes="144px" className="w-28 xl:w-36" />
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-[3%] hidden items-center lg:flex">
            <Decor n={2} flip sizes="144px" className="w-28 xl:w-36" />
          </div>
        </>
      }
    >
      <SectionHeading eyebrow="Vestimenta" title="Dress code" />
      <Reveal className="relative mx-auto max-w-xl">
        <div className="relative border border-sand px-8 py-14 text-center md:px-14 md:py-16">
          <span className="pointer-events-none absolute inset-2 border border-sand/60" aria-hidden="true" />
          <p className="font-display text-4xl font-light italic tracking-wide text-coffee md:text-5xl">
            {settings.dress_code_title}
          </p>
          {settings.dress_code_description ? (
            <p className="mx-auto mt-6 max-w-sm text-[0.95rem] font-light leading-relaxed text-coffee/80">
              {settings.dress_code_description}
            </p>
          ) : null}
          {settings.dress_code_notes ? (
            <>
              <div className="mx-auto my-7 h-px w-12 bg-sand" />
              <p className="mx-auto max-w-sm text-[0.7rem] uppercase leading-loose tracking-wideish text-olive">
                {settings.dress_code_notes}
              </p>
            </>
          ) : null}
        </div>
      </Reveal>
    </Section>
  );
}