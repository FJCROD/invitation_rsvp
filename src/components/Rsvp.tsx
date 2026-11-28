"use client";

import { useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import { OliveBranch } from "./Botanical";
import { getSupabase } from "@/lib/supabase";
import { whatsappLink } from "@/lib/utils";
import type { WeddingSettings } from "@/lib/types";

type Status = "idle" | "sending" | "ok" | "error";

export function Rsvp({ settings }: { settings: WeddingSettings }) {
  const [name, setName] = useState("");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [passes, setPasses] = useState(1);
  const [dietary, setDietary] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [fieldError, setFieldError] = useState("");

  const wa = whatsappLink(settings.whatsapp_number, settings.whatsapp_message);
  const supabase = getSupabase();
  const canSubmitToDb = settings.rsvp_enabled && Boolean(supabase);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError("");

    const guest = name.trim();
    if (guest.length < 2) return setFieldError("Escribe tu nombre completo.");
    if (attending === null) return setFieldError("Cuéntanos si podrás acompañarnos.");

    // Honeypot: un bot rellenó el campo oculto → fingimos éxito sin guardar
    if (honeypot) {
      setStatus("ok");
      return;
    }
    if (!supabase) return;

    setStatus("sending");
    const { error } = await supabase.from("rsvp_confirmations").insert({
      guest_name: guest.slice(0, 120),
      attending,
      passes_count: attending ? passes : 0,
      dietary_notes: dietary.trim().slice(0, 500),
      message: message.trim().slice(0, 1000),
    });

    if (error) {
      console.error("[invitacion] RSVP:", error.message);
      setStatus("error");
      return;
    }
    setStatus("ok");
  };

  return (
    <Section id="confirmacion">
      <SectionHeading
        eyebrow="Confirmación"
        title="¿Nos acompañas?"
        intro={settings.rsvp_note || undefined}
      />

      <Reveal className="mx-auto max-w-xl">
        {status === "ok" ? (
          <div className="border border-sand bg-champagne px-8 py-14 text-center" role="status">
            <OliveBranch className="mx-auto mb-6 w-24" />
            <p className="font-display text-4xl font-light italic text-coffee">
              {attending ? "¡Gracias por confirmar!" : "Gracias por avisarnos"}
            </p>
            <p className="mx-auto mt-5 max-w-sm text-[0.95rem] font-light leading-relaxed text-coffee/80">
              {attending
                ? "Nos hace mucha ilusión compartir este día contigo."
                : "Lamentamos que no puedas acompañarnos; te llevaremos en el corazón."}
            </p>
          </div>
        ) : canSubmitToDb ? (
          <form onSubmit={onSubmit} noValidate className="space-y-8 border border-sand bg-champagne px-7 py-10 md:px-10 md:py-12">
            <div>
              <label htmlFor="guest_name" className="eyebrow">Nombre completo</label>
              <input
                id="guest_name"
                className="field"
                value={name}
                maxLength={120}
                autoComplete="name"
                onChange={(e) => setName(e.target.value)}
                placeholder="Como aparece en tu invitación"
                required
              />
            </div>

            <fieldset>
              <legend className="eyebrow mb-4">¿Asistirás?</legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v: true, label: "Sí, ahí estaré" },
                  { v: false, label: "No podré asistir" },
                ].map((opt) => (
                  <label
                    key={String(opt.v)}
                    className={`cursor-pointer border px-3 py-3.5 text-center text-[0.68rem] uppercase tracking-wideish transition-colors duration-300 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-olive ${
                      attending === opt.v
                        ? "border-coffee bg-coffee text-ivory"
                        : "border-sand text-coffee hover:border-olive"
                    }`}
                  >
                    <input
                      type="radio"
                      name="attending"
                      className="sr-only"
                      checked={attending === opt.v}
                      onChange={() => setAttending(opt.v)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>

            {attending ? (
              <>
                <div>
                  <label htmlFor="passes" className="eyebrow">Número de personas</label>
                  <select
                    id="passes"
                    className="field"
                    value={passes}
                    onChange={(e) => setPasses(Number(e.target.value))}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "persona" : "personas"}
                      </option>
                    ))}
                  </select>
                </div>
                {/* <div>
                  <label htmlFor="dietary" className="eyebrow">Alergias o restricciones alimenticias</label>
                  <input
                    id="dietary"
                    className="field"
                    value={dietary}
                    maxLength={500}
                    onChange={(e) => setDietary(e.target.value)}
                    placeholder="Opcional"
                  />
                </div> */}
              </>
            ) : null}

            <div>
              <label htmlFor="message" className="eyebrow">Mensaje para los novios</label>
              <textarea
                id="message"
                className="field resize-none"
                rows={3}
                value={message}
                maxLength={1000}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Opcional"
              />
            </div>

            {/* Honeypot anti-spam (oculto para personas) */}
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label>
                No llenar
                <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </label>
            </div>

            {fieldError ? (
              <p className="text-sm text-coffee" role="alert">{fieldError}</p>
            ) : null}
            {status === "error" ? (
              <p className="text-sm text-coffee" role="alert">
                No pudimos guardar tu respuesta. Inténtalo de nuevo{wa ? " o confírmanos por WhatsApp." : "."}
              </p>
            ) : null}

            <div className="flex flex-col items-center gap-4 pt-2">
              <button type="submit" disabled={status === "sending"} className="btn-primary w-full">
                {status === "sending" ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : null}
                {status === "sending" ? "Enviando…" : "Confirmar asistencia"}
              </button>
              {/* {wa ? (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[0.68rem] uppercase tracking-wideish text-olive underline-offset-4 hover:underline">
                  <MessageCircle size={14} aria-hidden="true" />
                  O confirma por WhatsApp
                </a>
              ) : null} */}
            </div>
          </form>
        ) : (
          /* Sin Supabase o RSVP desactivado: solo WhatsApp */
          <div className="border border-sand bg-champagne px-8 py-12 text-center">
            <p className="font-display text-3xl font-light italic text-coffee">Confirma tu asistencia</p>
            {wa ? (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary mt-8">
                <MessageCircle size={14} aria-hidden="true" />
                Confirmar por WhatsApp
              </a>
            ) : (
              <p className="mt-4 text-[0.9rem] font-light text-coffee/75">
                Pronto habilitaremos la confirmación en línea.
              </p>
            )}
          </div>
        )}
      </Reveal>
    </Section>
  );
}
