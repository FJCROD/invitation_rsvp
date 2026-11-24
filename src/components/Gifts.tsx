"use client";

import { useState } from "react";
import { Banknote, Check, Copy, ExternalLink, Gift, Heart, Mail, Wallet, type LucideIcon } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import { copyToClipboard } from "@/lib/utils";
import type { GiftRegistry } from "@/lib/types";

export function Gifts({ registries }: { registries: GiftRegistry[] }) {

  const ICONS: Record<string, LucideIcon> = {
    gift: Gift,
    mail: Mail,
    banknote: Banknote,
    wallet: Wallet,
    heart: Heart,
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const items = registries.filter((r) => r.url.trim() || r.event_number.trim() || r.note.trim());
  if (!items.length) return null;

  const handleCopy = async (r: GiftRegistry) => {
    const ok = await copyToClipboard(r.event_number.trim());
    if (ok) {
      setCopiedId(r.id);
      setTimeout(() => setCopiedId((id) => (id === r.id ? null : id)), 2200);
    }
  };

  const grid =
    items.length === 1
      ? "max-w-md"
      : items.length === 2
        ? "max-w-3xl md:grid-cols-2"
        : "max-w-5xl md:grid-cols-2 lg:grid-cols-3";

  return (
    <Section id="regalos" tone="champagne">
      <SectionHeading
        eyebrow="Mesa de regalos"
        title="Tu compañía es nuestro mejor regalo"
        intro="Si deseas tener un detalle con nosotros, estas son nuestras mesas de regalos."
      />

      <div className={`mx-auto grid gap-6 md:gap-8 ${grid}`}>
        {items.map((r, i) => {
          const Icon = ICONS[(r.icon_name ?? "").toLowerCase()] ?? Gift;
          const copied = copiedId === r.id;
          return (
            <Reveal key={r.id} delay={(i % 3) * 0.1} className="h-full">
              <article className="flex h-full flex-col items-center border border-sand bg-ivory px-8 py-12 text-center">
                {/* <Gift size={26} strokeWidth={1.1} className="mb-5 text-olive" aria-hidden="true" />
                <p className="eyebrow mb-3">{r.store_name}</p> */}
                <Icon size={26} strokeWidth={1.1} className="mb-5 text-olive" aria-hidden="true" />
                {r.store_name.trim() ? <p className="eyebrow mb-3">{r.store_name}</p> : null}
                <h3 className="font-display text-3xl font-light italic text-coffee">{r.title}</h3>
                <div className="my-6 h-px w-12 bg-sand" />

                {r.event_number.trim() ? (
                  <div className="mb-8">
                    <p className="text-[0.62rem] uppercase tracking-wideish text-taupe">Número de evento</p>
                    <p className="mt-2 font-display text-4xl tabular-nums tracking-wideish text-coffee">
                      {r.event_number}
                    </p>
                  </div>
                ) : null}

                {r.note ? (
                  <p className="mb-8 max-w-xs text-[0.92rem] font-light leading-relaxed text-coffee/80">{r.note}</p>
                ) : null}

                <div className="mt-auto flex w-full flex-col items-center gap-3">
                  {r.event_number.trim() ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(r)}
                      className="btn-ghost w-full max-w-[16rem]"
                      aria-live="polite"
                    >
                      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                      {copied ? "Número copiado" : "Copiar número"}
                    </button>
                  ) : null}
                  {r.url.trim() ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary w-full max-w-[16rem]"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Ver mesa
                    </a>
                  ) : null}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}