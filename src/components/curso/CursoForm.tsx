"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { whatsappLink } from "@/lib/utils";
import { buildWhatsappMessage, COURSE } from "@/lib/curso";

type Status = "idle" | "sending" | "done";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-[#1B2B5E] placeholder:text-slate-400 transition focus:border-[#2BA6A0] focus:outline-none focus:ring-4 focus:ring-[#2BA6A0]/20";
const labelClass = "block text-sm font-semibold text-[#1B2B5E]";

export function CursoForm() {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [school, setSchool] = useState("");
  const [role, setRole] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setName("");
    setAge("");
    setSchool("");
    setRole("");
    setError("");
    setWaUrl(null);
    setSaved(false);
    setStatus("idle");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setError("");

    const fullName = name.trim().replace(/\s+/g, " ");
    const ageNum = Number(age);
    const schoolName = school.trim();

    if (fullName.length < 3) return setError("Escribe tu nombre completo.");
    if (!Number.isInteger(ageNum) || ageNum < 10 || ageNum > 99) return setError("Escribe una edad válida (en números).");
    if (schoolName.length < 2) return setError("Escribe tu escuela o institución.");
    if (!role) return setError("Selecciona tu función.");

    // Campo trampa para bots: fingimos éxito sin guardar ni abrir WhatsApp
    if (honeypot) {
      setSaved(true);
      setStatus("done");
      return;
    }

    setStatus("sending");

    // 1) Guardar en Supabase
    let ok = false;
    const supabase = getSupabase();
    if (supabase) {
      const { error: dbError } = await supabase.from("curso_registrations").insert({
        course_slug: COURSE.slug,
        full_name: fullName.slice(0, 120),
        age: ageNum,
        school: schoolName.slice(0, 160),
        role,
      });
      if (dbError) console.error("[curso] No se pudo guardar:", dbError.message);
      ok = !dbError;
    }

    // 2) Armar el mensaje de WhatsApp
    const wa = whatsappLink(COURSE.whatsappNumber, buildWhatsappMessage(fullName, ageNum, role, schoolName));

    // Si no se pudo guardar ni hay WhatsApp, no hay forma de registrar: avisamos
    if (!ok && !wa) {
      setStatus("idle");
      setError("No pudimos guardar tu registro. Revisa tu conexión e inténtalo de nuevo.");
      return;
    }

    setSaved(ok);
    setWaUrl(wa);
    setStatus("done");

    // 3) Ir a WhatsApp
    if (wa) window.location.assign(wa);
  };

  if (status === "done") {
    return (
      <div className="rounded-3xl border border-[#2BA6A0]/30 bg-white px-7 py-12 text-center shadow-sm" role="status">
        <CheckCircle2 size={48} className="mx-auto text-[#2BA6A0]" aria-hidden="true" />
        <h3 className="mt-5 text-2xl font-extrabold text-[#1B2B5E]">
          {saved ? "¡Registro guardado!" : "Casi listo"}
        </h3>

        {waUrl ? (
          <>
            <p className="mx-auto mt-3 max-w-sm text-[0.95rem] leading-relaxed text-[#1B2B5E]/80">
              {saved
                ? "Te estamos llevando a WhatsApp para enviar tu confirmación. Solo pulsa “Enviar”."
                : "No pudimos guardar tu registro en línea, pero puedes enviar tu confirmación por WhatsApp."}
            </p>
            <a
              href={waUrl}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-7 py-4 text-sm font-bold uppercase tracking-[0.1em] text-white shadow-md transition hover:brightness-95"
            >
              <MessageCircle size={18} aria-hidden="true" />
              Abrir WhatsApp
            </a>
          </>
        ) : (
          <p className="mx-auto mt-3 max-w-sm text-[0.95rem] leading-relaxed text-[#1B2B5E]/80">
            Tu asistencia quedó registrada. ¡Te esperamos el {COURSE.dateLabel}!
          </p>
        )}

        <button
          type="button"
          onClick={reset}
          className="mt-8 text-sm font-semibold text-[#1F8580] underline underline-offset-4 hover:text-[#1B2B5E]"
        >
          Registrar a otra persona
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-3xl border border-[#2BA6A0]/30 bg-white p-6 shadow-sm md:p-9"
    >
      <div>
        <label htmlFor="c_name" className={labelClass}>Nombre completo</label>
        <input
          id="c_name"
          className={inputClass}
          value={name}
          maxLength={120}
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre y apellidos"
          required
        />
      </div>

      <div>
        <label htmlFor="c_age" className={labelClass}>Edad</label>
        <input
          id="c_age"
          className={inputClass}
          value={age}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          onChange={(e) => setAge(e.target.value.replace(/\D/g, ""))}
          placeholder="Ej. 35"
          required
        />
      </div>

      <div>
        <label htmlFor="c_school" className={labelClass}>Escuela o institución</label>
        <input
          id="c_school"
          className={inputClass}
          value={school}
          maxLength={160}
          onChange={(e) => setSchool(e.target.value)}
          placeholder="Escuela o centro de trabajo"
          required
        />
      </div>

      <div>
        <label htmlFor="c_role" className={labelClass}>Función</label>
        <select
          id="c_role"
          className={`${inputClass} appearance-none`}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          required
        >
          <option value="" disabled>Selecciona una opción</option>
          {COURSE.roles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Honeypot anti-spam (oculto para personas) */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>
          No llenar
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>

      {error ? (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="pt-1">
        <button
          type="submit"
          disabled={status === "sending"}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2BA6A0] px-5 py-4 text-[0.8rem] font-bold uppercase tracking-[0.05em] text-white shadow-md transition hover:bg-[#1F8580] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2BA6A0] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "sending" ? (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <MessageCircle size={18} aria-hidden="true" />
          )}
          {status === "sending" ? "Enviando…" : "Confirmo mi asistencia"}
        </button>
        {COURSE.whatsappNumber ? (
          <p className="mt-3 text-center text-xs font-medium text-[#1B2B5E]/60">
            Se abrirá WhatsApp con tu confirmación lista para enviar.
          </p>
        ) : null}
      </div>
    </form>
  );
}
