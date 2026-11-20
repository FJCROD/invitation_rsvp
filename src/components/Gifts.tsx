"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Gift } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import { copyToClipboard } from "@/lib/utils";
import type { WeddingSettings } from "@/lib/types";

export function Gifts({ settings }: { settings: WeddingSettings }) {
  const [copied, setCopied] = useState(false);

  const hasLiverpool = Boolean(settings.liverpool_event_number.trim() || settings.liverpool_url.trim());
  const hasAmazon = Boolean(settings.amazon_url.trim());
  if (!hasLiverpool && !hasAmazon) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(settings.liverpool_event_number.trim());
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <Section id="regalos" tone="champagne">
      <SectionHeading
        eyebrow="Mesa de regalos"
        title="Tu compañía es nuestro mejor regalo"
        intro="Si deseas tener un detalle con nosotros, estas son nuestras mesas de regalos."
      />

      <div className={`mx-auto grid max-w-3xl gap-6 md:gap-8 ${hasLiverpool && hasAmazon ? "md:grid-cols-2" : ""}`}>
        {hasLiverpool && (
          <Reveal className="h-full">
            <article className="flex h-full flex-col items-center border border-sand bg-ivory px-8 py-12 text-center">
              <Gift size={26} strokeWidth={1.1} className="mb-5 text-olive" aria-hidden="true" />
              <p className="eyebrow mb-3">Liverpool</p>
              <h3 className="font-display text-3xl font-light italic text-coffee">Mesa de regalos</h3>
              <div className="my-6 h-px w-12 bg-sand" />

              {settings.liverpool_event_number.trim() ? (
                <div className="mb-8">
                  <p className="text-[0.62rem] uppercase tracking-wideish text-taupe">Número de evento</p>
                  <p className="mt-2 font-display text-4xl tabular-nums tracking-wideish text-coffee">
                    {settings.liverpool_event_number}
                  </p>
                </div>
              ) : null}

              <div className="mt-auto flex w-full flex-col items-center gap-3">
                {settings.liverpool_event_number.trim() ? (
                  <button type="button" onClick={handleCopy} className="btn-ghost w-full max-w-[16rem]" aria-live="polite">
                    {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copied ? "Número copiado" : "Copiar número"}
                  </button>
                ) : null}
                {settings.liverpool_url.trim() ? (
                  <a href={settings.liverpool_url} target="_blank" rel="noopener noreferrer" className="btn-primary w-full max-w-[16rem]">
                    <ExternalLink size={14} aria-hidden="true" />
                    Ver mesa
                  </a>
                ) : null}
              </div>
            </article>
          </Reveal>
        )}

        {hasAmazon && (
          <Reveal delay={0.12} className="h-full">
            <article className="flex h-full flex-col items-center border border-sand bg-ivory px-8 py-12 text-center">
              <Gift size={26} strokeWidth={1.1} className="mb-5 text-olive" aria-hidden="true" />
              <p className="eyebrow mb-3">Amazon</p>
              <h3 className="font-display text-3xl font-light italic text-coffee">{settings.amazon_title}</h3>
              <div className="my-6 h-px w-12 bg-sand" />
              {settings.amazon_note ? (
                <p className="mb-8 max-w-xs text-[0.92rem] font-light leading-relaxed text-coffee/80">
                  {settings.amazon_note}
                </p>
              ) : null}
              <a href={settings.amazon_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-auto w-full max-w-[16rem]">
                <ExternalLink size={14} aria-hidden="true" />
                Ver lista
              </a>
            </article>
          </Reveal>
        )}
      </div>
    </Section>
  );
}
