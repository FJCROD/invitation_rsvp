"use client";

import BrandMap from "@/components/map/BrandMap";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  addDays,
  calendarDays,
  dateInTz,
  type DayStatus,
} from "@/lib/fiesco/availability";
import {
  createAppointment,
  formatDateLong,
  formatPrice,
  loadBusyRanges,
  loadPublicData,
  waLink,
} from "@/lib/fiesco/data";
import type { BusinessMeta, BusyRange, PublicData } from "@/lib/fiesco/types";
import { accentColor } from "@/lib/fiesco/types";

/* Acento del negocio (businesses.color_acento) vía variable CSS;
   accentColor() valida el hex y cae al dorado por defecto. */
const GOLD = "var(--barber-accent)";
const inputCls =
  "min-h-[48px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-950 focus:ring-2 focus:ring-[color:var(--barber-accent)] sm:text-sm";
const labelCls =
  "mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500";
const focusCls =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--barber-accent)] focus-visible:ring-offset-2";
const WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];


/**
 * URL incrustable de Google Maps.
 * El enlace normal de compartir (maps.app.goo.gl o /maps/place/...)
 * no se puede meter en un iframe porque Google lo bloquea; solo
 * funciona el enlace de "Insertar un mapa" (/maps/embed?pb=...) o
 * la búsqueda con output=embed. Si url_mapa ya es de esos, se usa
 * tal cual; si no, se arma con la dirección del negocio.
 */
function mapEmbedUrl(business: PublicData["business"]): string | null {
  const raw = business.url_mapa?.trim();
  if (raw) {
    try {
      const url = new URL(raw);
      const host = url.hostname.replace(/^www\./, "");
      if (
        (host === "google.com" || host.endsWith(".google.com")) &&
        (url.pathname.includes("/maps/embed") ||
          url.searchParams.get("output") === "embed")
      ) {
        return raw;
      }
      const query =
        url.searchParams.get("q") ?? url.searchParams.get("query");
      if (query) {
        return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
      }
    } catch {
      // url_mapa no es una URL válida: se intenta con la dirección.
    }
  }
  const place = [business.nombre, business.direccion]
    .filter(Boolean)
    .join(", ")
    .trim();
  return place
    ? `https://www.google.com/maps?q=${encodeURIComponent(place)}&output=embed`
    : null;
}

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SectionHeading({
  eyebrow,
  title,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  dark?: boolean;
}) {
  return (
    <div>
      <p
        className="text-[0.68rem] font-bold uppercase tracking-[0.32em]"
        style={{ color: GOLD }}
      >
        {eyebrow}
      </p>
      <h2
        className={`mt-2 font-display text-4xl font-semibold leading-tight sm:text-5xl ${
          dark ? "text-white" : "text-neutral-950"
        }`}
      >
        {title}
      </h2>
      <div className="mt-4 h-px w-16" style={{ backgroundColor: GOLD }} aria-hidden />
    </div>
  );
}

function StepHeading({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-sm font-bold text-white">
        {n}
      </span>
      <div>
        <h3 className="text-base font-semibold text-neutral-950">{title}</h3>
        {hint && <p className="text-xs text-neutral-500">{hint}</p>}
      </div>
    </div>
  );
}

function IconClock({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

function IconPin({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden>
      <path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}

function IconCheck({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden>
      <path d="m4.5 12.5 5 5 10-11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconWhatsApp({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22c5.46 0 9.9-4.45 9.9-9.91C21.94 6.45 17.5 2 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.7 8.23 8.24 0 4.53-3.69 8.23-8.23 8.23Zm4.52-6.16c-.25-.13-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.24 3.74.59.26 1.06.41 1.42.52.6.19 1.14.17 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

export default function FiescoPublic({
  slug,
  initialBusiness,
}: {
  slug: string;
  initialBusiness: BusinessMeta;
}) {
  const [data, setData] = useState<PublicData | null | undefined>(undefined);
  const [busy, setBusy] = useState<BusyRange[]>([]);
  const [galleryFilter, setGalleryFilter] = useState("todas");

  const [serviceId, setServiceId] = useState("");
  const [barberId, setBarberId] = useState("any");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [accepts, setAccepts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    barberName: string;
    date: string;
    time: string;
    serviceName: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    loadPublicData(slug).then(async (loaded) => {
      if (!alive) return;
      setData(loaded);
      if (!loaded) return;
      if (loaded.business.estado_servicio === "suspendido") return;
      if (loaded.services[0]) setServiceId(loaded.services[0].id);
      const today = dateInTz(new Date(), loaded.business.zona_horaria);
      const ranges = await loadBusyRanges(
        slug,
        today,
        addDays(today, loaded.business.dias_maximos_apartar),
      );
      if (alive) setBusy(ranges);
    });
    return () => {
      alive = false;
    };
  }, [slug]);

  const service = data?.services.find((s) => s.id === serviceId) ?? data?.services[0];

  const days: DayStatus[] = useMemo(() => {
    if (!data || !service) return [];
    return calendarDays({
      business: data.business,
      durationMinutes: service.duracion_minutos,
      barberId,
      barbers: data.barbers,
      schedules: data.schedules,
      hours: data.hours,
      closures: data.closures,
      barberTimeOff: data.barberTimeOff,
      busy,
    });
  }, [data, service, barberId, busy]);

  const selectedDay = days.find((d) => d.date === date);
  const nextAvailable = days.find((d) => d.available);

  useEffect(() => {
    if (days.length && !days.some((d) => d.date === date && d.available)) {
      setDate(nextAvailable?.date ?? "");
      setTime("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const accent = accentColor(data?.business.color_acento ?? initialBusiness.color_acento);
  const accentStyle = { "--barber-accent": accent } as CSSProperties;

  // Suspendido por pago no reflejado: pantalla neutra, sin mencionar
  // pago/deuda/renta, sin contenido ni formulario. Los datos del negocio
  // siguen guardados; al reactivar, la página vuelve tal cual.
  const suspendedBusiness =
    data?.business.estado_servicio === "suspendido"
      ? data.business
      : initialBusiness.estado_servicio === "suspendido"
        ? initialBusiness
        : null;
  if (suspendedBusiness) {
    return (
      <main
        style={accentStyle}
        className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-5 py-16 text-center text-white"
      >
        {suspendedBusiness.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={suspendedBusiness.logo_url} alt={suspendedBusiness.nombre} className="max-h-28 w-auto object-contain" />
        ) : (
          <p className="font-display text-5xl font-semibold tracking-wide">{suspendedBusiness.nombre}</p>
        )}
        <div className="mt-6 h-px w-16" style={{ backgroundColor: GOLD }} aria-hidden />
        <h1 className="mt-6 font-display text-3xl font-semibold sm:text-4xl">
          Página temporalmente no disponible
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-neutral-300">
          Estamos haciendo ajustes en esta página. Para información o para
          agendar, contacta directamente a {suspendedBusiness.nombre}.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {suspendedBusiness.whatsapp && (
            <a
              href={waLink(suspendedBusiness.whatsapp, `Hola ${suspendedBusiness.nombre}, quiero información para una cita.`)}
              target="_blank" rel="noreferrer"
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#25D366] px-7 py-3 text-sm font-semibold text-white transition hover:brightness-110 ${focusCls}`}
            >
              <IconWhatsApp className="h-5 w-5" /> WhatsApp
            </a>
          )}
          {suspendedBusiness.instagram && (
            <a
              href={suspendedBusiness.instagram}
              target="_blank" rel="noreferrer"
              className={`inline-flex min-h-[48px] items-center rounded-full border border-neutral-600 px-7 py-3 text-sm font-semibold text-white transition hover:border-white ${focusCls}`}
            >
              Instagram
            </a>
          )}
        </div>
        <p className="mt-14 text-xs text-neutral-500">
          Desarrollado por{" "}
          <a href="/" className={`font-semibold text-neutral-300 underline-offset-4 transition hover:text-white hover:underline ${focusCls}`}>
            AsuFran Studio AI
          </a>
        </p>
      </main>
    );
  }

  if (data === undefined) {
    return (
      <main
        style={accentStyle}
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-neutral-950 px-5 text-center text-white"
      >
        {initialBusiness.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={initialBusiness.logo_url} alt={initialBusiness.nombre} className="max-h-24 w-auto object-contain" />
        ) : (
          <p className="font-display text-4xl font-semibold tracking-wide">{initialBusiness.nombre}</p>
        )}
        <div className="mt-2 h-px w-16 animate-pulse" style={{ backgroundColor: GOLD }} aria-hidden />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-neutral-950 px-5 text-center text-white">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.35em] text-neutral-400">404</p>
        <h1 className="font-display text-4xl font-semibold">Esta barbería no existe</h1>
        <p className="max-w-sm text-sm text-neutral-400">
          Revisa el enlace o pide a la barbería su dirección correcta.
        </p>
        <a href="/" className="mt-3 inline-flex min-h-[48px] items-center rounded-full bg-white px-7 py-3 text-sm font-semibold text-neutral-950">
          Ir al inicio
        </a>
      </main>
    );
  }

  const { business } = data;
  const gallery =
    galleryFilter === "todas"
      ? data.gallery
      : data.gallery.filter((g) => g.categoria === galleryFilter);
  const todayStr = dateInTz(new Date(), business.zona_horaria);
  const todayPromos = data.promotions.filter(
    (p) =>
      (!p.vigencia_inicio || p.vigencia_inicio <= todayStr) &&
      (!p.vigencia_fin || p.vigencia_fin >= todayStr),
  );
  const heroImage =
    data.gallery.find((g) => g.categoria === "studio")?.foto_url ??
    data.gallery[0]?.foto_url ??
    null;
  const todayWeekday = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const todayHours = data.hours.find((h) => h.dia_semana === todayWeekday);
  const todayHoursLabel =
    todayHours?.abierto && todayHours.hora_apertura && todayHours.hora_cierre
      ? `Hoy ${todayHours.hora_apertura.slice(0, 5)}–${todayHours.hora_cierre.slice(0, 5)}`
      : "Hoy cerrado";
  const selectedBarber =
    barberId === "any" ? null : data.barbers.find((b) => b.id === barberId) ?? null;
  const weekHours = [1, 2, 3, 4, 5, 6, 0]
    .map((dia) => data.hours.find((h) => h.dia_semana === dia))
    .filter((h): h is NonNullable<typeof h> => Boolean(h));

  function chooseService(id: string, scroll = false) {
    setServiceId(id);
    setTime("");
    if (scroll) scrollToId("citas");
  }

  function chooseBarber(id: string, scroll = false) {
    setBarberId(id);
    setTime("");
    // La selección de barbero alimenta la agenda y sigue con servicios.
    if (scroll) scrollToId("servicios");
  }

  async function submit() {
    setError(null);
    if (!service || !selectedDay || !time) {
      setError("Elige servicio, fecha y hora.");
      return;
    }
    const slot = selectedDay.slots.find((s) => s.time === time);
    if (!slot) {
      setError("Ese horario ya no está disponible. Elige otro.");
      return;
    }
    if (name.trim().length < 2) return setError("Escribe tu nombre.");
    if (phone.replace(/\D/g, "").length < 10)
      return setError("Escribe tu teléfono de 10 dígitos.");
    if (!accepts)
      return setError("Acepta que te contacten por WhatsApp para confirmar tu cita.");

    setSubmitting(true);
    try {
      const result = await createAppointment({
        slug,
        serviceId: service.id,
        barberId: barberId === "any" ? null : barberId,
        startUtcIso: slot.startUtc,
        name: name.trim(),
        phone,
        acceptsWhatsapp: accepts,
      });
      setConfirmed({
        barberName: result.barber_nombre,
        date,
        time,
        serviceName: service.nombre,
      });
      const today = dateInTz(new Date(), business.zona_horaria);
      setBusy(
        await loadBusyRanges(slug, today, addDays(today, business.dias_maximos_apartar)),
      );
      scrollToId("citas");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo apartar la cita.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappAppointmentMessage = confirmed
    ? `Hola ${business.nombre}, soy ${name}. Aparté una cita desde la página: ${confirmed.serviceName} con ${confirmed.barberName} el ${formatDateLong(confirmed.date)} a las ${confirmed.time}. ¿Me la confirman?`
    : "";

  const navLinks = [
    ["Equipo", "equipo"],
    ["Servicios", "servicios"],
    ["Citas", "citas"],
    ["Galería", "galeria"],
    ["Productos", "productos"],
    ["Ubicación", "ubicacion"],
  ] as const;

  return (
    <main style={accentStyle} className="min-h-screen bg-white font-body text-neutral-900 antialiased">
      {data.configWarning && (
        <div className="bg-amber-100 px-4 py-2.5 text-center text-xs font-medium text-amber-900">
          {data.configWarning}
        </div>
      )}

      {/* Barra superior */}
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/90 text-white backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <a href="#inicio" className={`flex min-w-0 items-center gap-2 ${focusCls}`} aria-label={business.nombre}>
            {business.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logo_url} alt={business.nombre} className="h-10 w-auto max-w-[180px] object-contain" />
            ) : (
              <span className="truncate font-display text-2xl font-semibold tracking-wide">{business.nombre}</span>
            )}
          </a>
          <div className="hidden items-center gap-6 text-sm text-neutral-300 lg:flex">
            {navLinks.map(([label, id]) => (
              <a key={id} href={`#${id}`} className={`py-2 transition hover:text-white ${focusCls}`}>
                {label}
              </a>
            ))}
          </div>
          <a
            href="#equipo"
            className={`inline-flex min-h-[44px] items-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 ${focusCls}`}
          >
            Agendar
          </a>
        </div>
      </nav>

      {/* Portada */}
      <header id="inicio" className="relative overflow-hidden bg-neutral-950 text-white">
        {heroImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroImage}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/55 to-neutral-950/25"
          aria-hidden
        />
        <div className="relative mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-end px-5 pb-14 pt-24 sm:pb-20">
          <p
            className="text-[0.68rem] font-bold uppercase tracking-[0.35em]"
            style={{ color: GOLD }}
          >
            Barbería{business.direccion ? ` · ${business.direccion}` : ""}
          </p>
          {business.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.logo_url}
              alt={business.nombre}
              className="mt-5 max-h-36 w-auto max-w-full object-contain object-left sm:max-h-44"
            />
          ) : (
            <h1 className="mt-4 max-w-4xl break-words font-display text-6xl font-semibold leading-[0.98] tracking-wide sm:text-8xl lg:text-9xl">
              {business.nombre}
            </h1>
          )}
          <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-200 sm:text-lg">
            {business.frase ??
              "Cortes, barba y experiencia. Atención enfocada en calidad y detalle, con cita en línea en menos de un minuto."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#equipo"
              className={`inline-flex min-h-[52px] items-center rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-neutral-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-neutral-100 ${focusCls}`}
            >
              Agendar cita
            </a>
            {business.whatsapp ? (
              <a
                href={waLink(business.whatsapp, `Hola ${business.nombre}, quiero información para una cita.`)}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex min-h-[52px] items-center gap-2 rounded-full border border-white/50 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-white hover:bg-white/10 ${focusCls}`}
              >
                <IconWhatsApp className="h-5 w-5" />
                WhatsApp
              </a>
            ) : (
              business.instagram && (
                <a
                  href={business.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-[52px] items-center rounded-full border border-white/50 px-8 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-white hover:bg-white/10 ${focusCls}`}
                >
                  Instagram
                </a>
              )
            )}
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-300">
            {business.direccion && (
              <li className="flex items-center gap-2">
                <IconPin className="h-4 w-4 shrink-0" />
                {business.direccion}
              </li>
            )}
            <li className="flex items-center gap-2">
              <IconClock className="h-4 w-4 shrink-0" />
              {todayHoursLabel}
            </li>
            {business.instagram && (
              <li>
                <a
                  href={business.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className={`underline decoration-neutral-500 underline-offset-4 transition hover:text-white ${focusCls}`}
                >
                  {(() => {
                    try {
                      const handle = new URL(business.instagram).pathname.replace(/\//g, "");
                      return handle ? `@${handle}` : "Instagram";
                    } catch {
                      return "Instagram";
                    }
                  })()}
                </a>
              </li>
            )}
          </ul>
        </div>
      </header>

      {/* Dinámicas */}
      {todayPromos.length > 0 && (
        <section className="border-b border-neutral-100 bg-[#FAF7F1]">
          <div className="mx-auto max-w-6xl px-5 py-12">
            <SectionHeading eyebrow="Solo por tiempo limitado" title="Dinámicas del momento" />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {todayPromos.map((p) => (
                <article
                  key={p.id}
                  className="group relative overflow-hidden rounded-3xl bg-neutral-950 p-6 text-white shadow-sm transition hover:shadow-xl sm:p-7"
                >
                  <div
                    className="absolute inset-y-0 left-0 w-1"
                    style={{ backgroundColor: GOLD }}
                    aria-hidden
                  />
                  <h3 className="font-display text-3xl font-semibold">{p.titulo}</h3>
                  {p.descripcion && (
                    <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                      {p.descripcion}
                    </p>
                  )}
                  <a
                    href="#equipo"
                    className={`mt-5 inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4 ${focusCls}`}
                    style={{ color: GOLD }}
                  >
                    Apartar mi lugar
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Equipo */}
      <section id="equipo" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Manos expertas" title="El equipo" />
          <p className="max-w-sm text-sm leading-relaxed text-neutral-500">
            Primero elige a tu barbero y luego el servicio. Esa selección ya
            queda puesta en la agenda.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            aria-pressed={barberId === "any"}
            onClick={() => chooseBarber("any", true)}
            className={`group rounded-3xl border p-6 text-center transition hover:-translate-y-0.5 hover:shadow-lg ${focusCls} ${
              barberId === "any"
                ? "border-neutral-950 bg-neutral-950 text-white shadow-lg"
                : "border-neutral-200 bg-white hover:border-neutral-400"
            }`}
          >
            <span
              className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full font-display text-4xl font-semibold ${
                barberId === "any" ? "bg-white text-neutral-950" : "bg-neutral-950 text-white"
              }`}
              aria-hidden
            >
              {business.nombre.charAt(0).toUpperCase()}
            </span>
            <span className="mt-4 block font-display text-2xl font-semibold">
              Sin preferencia
            </span>
            <span className={`mt-1 block text-sm ${barberId === "any" ? "text-neutral-300" : "text-neutral-500"}`}>
              Primero disponible
            </span>
            <span
              className="mt-4 block text-sm font-semibold underline underline-offset-4"
              style={barberId === "any" ? { color: GOLD } : undefined}
            >
              {barberId === "any" ? "Elegido · elegir servicio" : "Elegir y seguir"}
            </span>
          </button>
          {data.barbers.map((b) => {
            const selected = barberId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseBarber(b.id, true)}
                className={`group rounded-3xl border p-6 text-center transition hover:-translate-y-0.5 hover:shadow-lg ${focusCls} ${
                  selected
                    ? "border-neutral-950 bg-neutral-950 text-white shadow-lg"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                {b.foto_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={b.foto_url}
                    alt={b.nombre}
                    className="mx-auto h-24 w-24 rounded-full object-cover ring-2 ring-neutral-100"
                  />
                ) : (
                  <span
                    className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full font-display text-4xl font-semibold ${
                      selected ? "bg-white text-neutral-950" : "bg-neutral-950 text-white"
                    }`}
                    aria-hidden
                  >
                    {b.nombre.charAt(0)}
                  </span>
                )}
                <span className="mt-4 block font-display text-2xl font-semibold">
                  {b.nombre}
                </span>
                {b.especialidad && (
                  <span className={`mt-1 block text-sm ${selected ? "text-neutral-300" : "text-neutral-500"}`}>
                    {b.especialidad}
                  </span>
                )}
                <span
                  className="mt-4 block text-sm font-semibold underline underline-offset-4"
                  style={selected ? { color: GOLD } : undefined}
                >
                  {selected ? "Elegido · elegir servicio" : "Elegir y seguir"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Servicios */}
      <section id="servicios" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Menú de servicios" title="Servicios" />
          <p className="max-w-sm text-sm leading-relaxed text-neutral-500">
            Ahora elige el servicio. Al tocarlo bajas a la agenda con tu
            barbero y servicio ya seleccionados.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.services.map((s) => {
            const selected = service?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseService(s.id, true)}
                className={`group flex min-h-[44px] flex-col rounded-3xl border p-6 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${focusCls} ${
                  selected
                    ? "border-neutral-950 bg-neutral-950 text-white shadow-lg"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-2xl font-semibold leading-tight">
                    {s.nombre}
                  </span>
                  {selected && (
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-950"
                      style={{ backgroundColor: GOLD }}
                      aria-label="Servicio elegido"
                    >
                      <IconCheck className="h-4 w-4" />
                    </span>
                  )}
                </span>
                {s.descripcion && (
                  <span
                    className={`mt-2 text-sm leading-relaxed ${
                      selected ? "text-neutral-300" : "text-neutral-500"
                    }`}
                  >
                    {s.descripcion}
                  </span>
                )}
                <span className="mt-auto flex items-end justify-between pt-6">
                  <span className="font-display text-3xl font-semibold">
                    {formatPrice(s.precio)}
                  </span>
                  <span
                    className={`flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider ${
                      selected ? "text-neutral-300" : "text-neutral-400"
                    }`}
                  >
                    <IconClock className="h-3.5 w-3.5" />
                    {s.duracion_minutos} min
                  </span>
                </span>
                <span
                  className="mt-4 text-sm font-semibold underline underline-offset-4"
                  style={selected ? { color: GOLD } : undefined}
                >
                  {selected ? "Elegido · agendar" : "Elegir y agendar"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Citas */}
      <section id="citas" className="scroll-mt-20 bg-neutral-50 px-5 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <SectionHeading eyebrow="Reserva en línea" title="Agenda tu cita" />
            <p className="mt-4 text-sm leading-relaxed text-neutral-500 sm:text-base">
              Tu barbero y servicio ya van elegidos. Solo falta fecha y hora;
              tu cita queda apartada y el
              studio te la confirma por WhatsApp.
            </p>
          </div>

          {confirmed ? (
            <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-neutral-200 bg-white p-8 text-center shadow-sm sm:p-10">
              <span
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-neutral-950"
                style={{ backgroundColor: GOLD }}
              >
                <IconCheck className="h-8 w-8" />
              </span>
              <h3 className="mt-5 font-display text-4xl font-semibold">Cita apartada</h3>
              <p className="mt-3 text-base text-neutral-700">
                {confirmed.serviceName} con {confirmed.barberName}
                <br />
                <span className="capitalize">{formatDateLong(confirmed.date)}</span> a
                las {confirmed.time}
              </p>
              <p className="mt-3 text-sm text-neutral-500">
                Falta que la barbería te la confirme por WhatsApp.
              </p>
              {business.whatsapp && (
                <a
                  href={waLink(business.whatsapp, whatsappAppointmentMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-6 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#1FA855] px-8 py-3.5 text-sm font-semibold text-white shadow transition hover:bg-[#178a45] ${focusCls}`}
                >
                  <IconWhatsApp className="h-5 w-5" />
                  Enviar cita por WhatsApp
                </a>
              )}
              <div>
                <button
                  onClick={() => {
                    setConfirmed(null);
                    setTime("");
                  }}
                  className={`mt-5 min-h-[44px] px-3 text-sm font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-950 ${focusCls}`}
                >
                  Apartar otra cita
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8">
                {/* Paso 1 */}
                <div>
                  <StepHeading n={1} title="Barbero" hint="O deja que la barbería te asigne al primero disponible." />
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={barberId === "any"}
                    onClick={() => chooseBarber("any")}
                    className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-4 text-left transition hover:shadow ${focusCls} ${
                      barberId === "any"
                        ? "border-neutral-950 bg-neutral-950 text-white"
                        : "border-neutral-200 bg-white hover:border-neutral-400"
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold ${
                        barberId === "any" ? "bg-white text-neutral-950" : "bg-neutral-950 text-white"
                      }`}
                      aria-hidden
                    >
                      {business.nombre.charAt(0).toUpperCase()}
                    </span>
                    <span>
                      <span className="block font-semibold">Sin preferencia</span>
                      <span className={`block text-xs ${barberId === "any" ? "text-neutral-300" : "text-neutral-500"}`}>
                        Primero disponible
                      </span>
                    </span>
                  </button>
                  {data.barbers.map((b) => {
                    const selected = barberId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => chooseBarber(b.id)}
                        className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-4 text-left transition hover:shadow ${focusCls} ${
                          selected
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-200 bg-white hover:border-neutral-400"
                        }`}
                      >
                        {b.foto_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.foto_url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                        ) : (
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-lg font-semibold ${
                              selected ? "bg-white text-neutral-950" : "bg-neutral-950 text-white"
                            }`}
                            aria-hidden
                          >
                            {b.nombre.charAt(0)}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{b.nombre}</span>
                          {b.especialidad && (
                            <span className={`block truncate text-xs ${selected ? "text-neutral-300" : "text-neutral-500"}`}>
                              {b.especialidad}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Paso 2 */}
                <div className="mt-9">
                  <StepHeading n={2} title="Servicio" />
                </div>
                <div className="mt-4">
                  <label className={labelCls} htmlFor="f-service">Servicio</label>
                  <select
                    id="f-service"
                    className={inputCls}
                    value={service?.id ?? ""}
                    onChange={(e) => chooseService(e.target.value)}
                  >
                    {data.services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} · {formatPrice(s.precio)} · {s.duracion_minutos} min
                      </option>
                    ))}
                  </select>
                </div>

                {/* Paso 3 */}
                <div className="mt-9">
                  <StepHeading n={3} title="Fecha" hint="Los días apagados no se pueden apartar." />
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {days.map((d) => {
                    const dt = new Date(`${d.date}T12:00:00Z`);
                    const weekday = new Intl.DateTimeFormat("es-MX", {
                      weekday: "short",
                      timeZone: "UTC",
                    }).format(dt);
                    const dayNum = dt.getUTCDate();
                    const month = new Intl.DateTimeFormat("es-MX", {
                      month: "short",
                      timeZone: "UTC",
                    }).format(dt);
                    const selected = date === d.date && d.available;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled={!d.available}
                        aria-pressed={selected}
                        aria-label={
                          d.available
                            ? `${weekday} ${dayNum} de ${month}`
                            : `${weekday} ${dayNum} de ${month}: ${d.reason ?? "no disponible"}`
                        }
                        onClick={() => {
                          setDate(d.date);
                          setTime("");
                        }}
                        className={`min-h-[68px] rounded-2xl border px-1 py-2.5 text-center transition ${focusCls} ${
                          !d.available
                            ? "cursor-not-allowed border-neutral-100 bg-neutral-50 text-neutral-300"
                            : selected
                              ? "border-neutral-950 bg-neutral-950 text-white shadow"
                              : "border-neutral-200 bg-white hover:-translate-y-0.5 hover:border-neutral-950 hover:shadow"
                        }`}
                      >
                        <span className="block text-[0.65rem] font-medium uppercase tracking-wider">
                          {weekday}
                        </span>
                        <span
                          className={`block text-xl font-bold leading-tight ${!d.available ? "line-through" : ""}`}
                        >
                          {dayNum}
                        </span>
                        <span className="block truncate text-[0.62rem] uppercase tracking-wide">
                          {d.available ? month : d.reason}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Paso 4 */}
                <div className="mt-9">
                  <StepHeading n={4} title="Hora" />
                </div>
                <div className="mt-4">
                  {selectedDay && selectedDay.slots.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedDay.slots.map((slot) => (
                        <button
                          key={slot.time}
                          type="button"
                          aria-pressed={time === slot.time}
                          onClick={() => setTime(slot.time)}
                          className={`min-h-[44px] rounded-full border px-5 py-2.5 text-sm font-semibold transition ${focusCls} ${
                            time === slot.time
                              ? "border-neutral-950 bg-neutral-950 text-white shadow"
                              : "border-neutral-300 bg-white hover:border-neutral-950 hover:shadow-sm"
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-500">
                      Sin horarios disponibles este día.
                      {nextAvailable && nextAvailable.date !== date && (
                        <>
                          {" "}
                          <button
                            type="button"
                            className={`min-h-[44px] font-semibold text-neutral-950 underline underline-offset-4 ${focusCls}`}
                            onClick={() => setDate(nextAvailable.date)}
                          >
                            Ver el siguiente día con lugares
                          </button>
                        </>
                      )}
                    </p>
                  )}
                </div>

                {/* Paso 5 */}
                <div className="mt-9">
                  <StepHeading n={5} title="Tus datos" hint="Solo para confirmar tu cita por WhatsApp." />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls} htmlFor="f-name">Tu nombre</label>
                    <input
                      id="f-name"
                      className={inputCls}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nombre y apellido"
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="f-phone">WhatsApp (10 dígitos)</label>
                    <input
                      id="f-phone"
                      className={inputCls}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="55 1234 5678"
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </div>
                </div>
                <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-2xl bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 accent-neutral-950"
                    checked={accepts}
                    onChange={(e) => setAccepts(e.target.checked)}
                  />
                  <span>
                    Acepto que me contacten por WhatsApp para confirmar mi cita.
                  </span>
                </label>
              </div>

              {/* Resumen */}
              <aside className="rounded-3xl bg-neutral-950 p-6 text-white shadow-lg lg:sticky lg:top-24">
                <p
                  className="text-[0.68rem] font-bold uppercase tracking-[0.32em]"
                  style={{ color: GOLD }}
                >
                  Tu cita
                </p>
                <dl className="mt-5 space-y-4 text-sm">
<div className="flex items-start justify-between gap-4">
                    <dt className="text-neutral-400">Barbero</dt>
                    <dd className="text-right font-semibold">
                      {selectedBarber?.nombre ?? "Sin preferencia"}
                    </dd>
                  </div>
<div className="flex items-start justify-between gap-4">
                    <dt className="text-neutral-400">Servicio</dt>
                    <dd className="text-right font-semibold">{service?.nombre ?? "—"}</dd>
                  </div>                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-neutral-400">Fecha</dt>
                    <dd className="text-right font-semibold capitalize">
                      {date ? formatDateLong(date) : "Elige un día"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-neutral-400">Hora</dt>
                    <dd className="text-right font-semibold">{time || "Elige una hora"}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-t border-white/15 pt-4">
                    <dt className="text-neutral-400">Duración</dt>
                    <dd className="font-semibold">
                      {service ? `${service.duracion_minutos} min` : "—"}
                    </dd>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <dt className="text-neutral-400">Total en la barbería</dt>
                    <dd className="font-display text-3xl font-semibold">
                      {service ? formatPrice(service.precio) : "—"}
                    </dd>
                  </div>
                </dl>

                {error && (
                  <p role="alert" className="mt-5 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={submit}
                  disabled={submitting || !time}
                  className={`mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-neutral-950 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 ${focusCls}`}
                >
                  {submitting && (
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-950"
                      aria-hidden
                    />
                  )}
                  {submitting ? "Apartando tu cita…" : "Apartar cita"}
                </button>
                <p className="mt-3 text-center text-xs leading-relaxed text-neutral-400">
                  {time
                    ? "Al apartar, la barbería te confirma por WhatsApp."
                    : "Elige una hora para poder apartar."}
                </p>
              </aside>
            </div>
          )}
        </div>
      </section>

      {/* Galería */}
      {data.gallery.length > 0 && (
        <section id="galeria" className="scroll-mt-24 bg-[#FAF7F1] px-5 py-16">
          <div className="mx-auto max-w-6xl">
            <SectionHeading eyebrow="Resultados reales" title="Galería" />
            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filtrar galería">
              {["todas", "cortes", "barba", "studio"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={galleryFilter === cat}
                  onClick={() => setGalleryFilter(cat)}
                  className={`min-h-[44px] rounded-full border px-5 py-2.5 text-sm font-semibold capitalize transition ${focusCls} ${
                    galleryFilter === cat
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-300 bg-white hover:border-neutral-950"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {gallery.length > 0 ? (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {gallery.map((g) => (
                  <figure
                    key={g.id}
                    className="group relative overflow-hidden rounded-3xl bg-neutral-200 shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={g.foto_url}
                      alt={`Resultado ${g.categoria} en ${business.nombre}`}
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-square"
                    />
                    <figcaption className="absolute bottom-3 left-3 rounded-full bg-neutral-950/75 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white backdrop-blur">
                      {g.categoria}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="mt-6 rounded-3xl border border-dashed border-neutral-300 bg-white px-5 py-8 text-center text-sm text-neutral-500">
                Todavía no hay fotos en esta categoría.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Productos */}
      {data.products.length > 0 && (
        <section id="productos" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Para llevar a casa" title="Productos" />
            <p className="max-w-sm text-sm leading-relaxed text-neutral-500">
              Aparta por WhatsApp y recógelo en tu próxima visita.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.products.map((p) => (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="relative">
                  {p.foto_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.foto_url}
                      alt={p.nombre}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center bg-neutral-950 font-display text-6xl font-semibold text-white" aria-hidden>
                      {p.nombre.charAt(0)}
                    </div>
                  )}
                  <span
                    className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] ${
                      p.disponible
                        ? "bg-white/90 text-neutral-950"
                        : "bg-neutral-950/80 text-white"
                    }`}
                  >
                    {p.disponible ? "Disponible" : "Agotado"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-2xl font-semibold leading-tight">
                    {p.nombre}
                  </h3>
                  {p.descripcion && (
                    <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">
                      {p.descripcion}
                    </p>
                  )}
                  <p className="mt-auto pt-5 font-display text-3xl font-semibold">
                    {formatPrice(p.precio)}
                  </p>
                  {p.disponible && business.whatsapp ? (
                    <a
                      href={waLink(
                        business.whatsapp,
                        `Hola ${business.nombre}, quiero apartar: ${p.nombre} (${formatPrice(p.precio)}). ¿Sigue disponible?`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 ${focusCls}`}
                    >
                      <IconWhatsApp className="h-[18px] w-[18px]" />
                      Apartar por WhatsApp
                    </a>
                  ) : (
                    <p className="mt-4 flex min-h-[48px] items-center text-sm font-medium text-neutral-400">
                      {p.disponible ? "Disponible en la barbería" : "Agotado por ahora"}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Reseñas + ubicación */}
      <section id="ubicacion" className="scroll-mt-20 bg-neutral-950 px-5 py-16 text-white">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="Visítanos" title="Ubicación y redes" dark />
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-neutral-300">
                <IconPin className="h-4 w-4" /> Redes
              </h3>
              <div className="mt-5 flex flex-wrap gap-2">
                {business.instagram && (
                  <a href={business.instagram} target="_blank" rel="noreferrer" className={`inline-flex min-h-[44px] items-center rounded-full border border-neutral-600 px-5 py-2.5 text-sm font-medium transition hover:border-white ${focusCls}`}>
                    Instagram
                  </a>
                )}
                {business.facebook && (
                  <a href={business.facebook} target="_blank" rel="noreferrer" className={`inline-flex min-h-[44px] items-center rounded-full border border-neutral-600 px-5 py-2.5 text-sm font-medium transition hover:border-white ${focusCls}`}>
                    Facebook
                  </a>
                )}
                {business.tiktok && (
                  <a href={business.tiktok} target="_blank" rel="noreferrer" className={`inline-flex min-h-[44px] items-center rounded-full border border-neutral-600 px-5 py-2.5 text-sm font-medium transition hover:border-white ${focusCls}`}>
                    TikTok
                  </a>
                )}
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-neutral-300">
                <IconClock className="h-4 w-4" /> Horario
              </h3>
              <ul className="mt-3 divide-y divide-white/10 text-sm">
                {weekHours.map((h) => (
                  <li
                    key={h.id}
                    className={`flex items-center justify-between py-2 ${
                      h.dia_semana === todayWeekday ? "font-semibold text-white" : "text-neutral-400"
                    }`}
                  >
                    <span>
                      {WEEKDAYS[h.dia_semana]}
                      {h.dia_semana === todayWeekday && (
                        <span className="ml-2 text-[0.65rem] font-bold uppercase tracking-widest" style={{ color: GOLD }}>
                          Hoy
                        </span>
                      )}
                    </span>
                    <span>
                      {h.abierto && h.hora_apertura && h.hora_cierre
                        ? `${h.hora_apertura.slice(0, 5)}–${h.hora_cierre.slice(0, 5)}`
                        : "Cerrado"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-neutral-300">
                Reseñas
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                Mira lo que dicen nuestros clientes en Google antes de tu primera
                visita.
              </p>
              {business.url_resenas_google ? (
                <a
                  href={business.url_resenas_google}
                  target="_blank"
                  rel="noreferrer"
                  className={`mt-5 inline-flex min-h-[48px] items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 ${focusCls}`}
                >
                  Ver reseñas en Google
                </a>
              ) : (
                <p className="mt-5 text-sm text-neutral-500">
                  Enlace de reseñas por configurar en el panel.
                </p>
              )}
              <a
                href="#equipo"
                className={`mt-6 inline-flex min-h-[44px] items-center text-sm font-semibold underline underline-offset-4 ${focusCls}`}
                style={{ color: GOLD }}
              >
                Agendar mi cita
              </a>
            </div>
          </div>

          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-neutral-300">
            <IconPin className="h-4 w-4" /> Dirección
          </h3>
          {business.direccion ? (
            <p className="mt-3 text-sm leading-relaxed text-neutral-300">
              {business.direccion}
            </p>
          ) : (
            <p className="mt-3 text-sm text-neutral-500">
              Dirección por configurar en el panel.
            </p>
          )}
          {business.url_mapa && (
                  <a href={business.url_mapa} target="_blank" rel="noreferrer" className={`inline-flex min-h-[44px] items-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 ${focusCls}`}>
                    Cómo llegar
                  </a>
          )}
          {business.latitud != null && business.longitud != null && (
            <div className="-mx-5 mt-10">
              <BrandMap
                nombre={business.nombre}
                direccion={business.direccion ?? ""}
                horario={todayHoursLabel}
                foto={data.gallery.find((g) => g.categoria === "studio")?.foto_url ?? business.logo_url ?? null}
                latitud={business.latitud}
                longitud={business.longitud}
              />
            </div>
          )}
        </div>
      </section>

      {/* Pie de página */}
      <footer className="border-t border-white/10 bg-neutral-950 px-5 pb-28 pt-10 text-white sm:pb-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {business.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logo_url} alt={business.nombre} className="max-h-16 w-auto max-w-[220px] object-contain object-left" />
            ) : (
              <p className="font-display text-3xl font-semibold tracking-wide">{business.nombre}</p>
            )}
            {business.direccion && (
              <p className="mt-2 text-[0.62rem] uppercase tracking-[0.35em] text-neutral-400">
                {business.direccion}
              </p>
            )}
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-400">
              {business.frase ?? "Cortes, barba y experiencia. Atención enfocada en calidad y detalle."}
            </p>
          </div>
          <nav aria-label="Secciones" className="grid grid-cols-2 gap-x-10 gap-y-1 text-sm text-neutral-300">
            {navLinks.map(([label, id]) => (
              <a key={id} href={`#${id}`} className={`inline-flex min-h-[44px] items-center transition hover:text-white ${focusCls}`}>
                {label}
              </a>
            ))}
          </nav>
        </div>
        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} {business.nombre}. Todos los derechos reservados.</p>
          <p>
            Desarrollado por{" "}
            <a href="/" className={`font-semibold text-neutral-300 underline-offset-4 transition hover:text-white hover:underline ${focusCls}`}>
              AsuFran Studio AI
            </a>
          </p>
          <a
            href={`/${slug}/admin`}
            className={`inline-flex min-h-[44px] items-center underline underline-offset-4 transition hover:text-white ${focusCls}`}
          >
            Soy el negocio
          </a>
        </div>
      </footer>

      {business.whatsapp && (
        <a
          href={waLink(business.whatsapp, `Hola ${business.nombre}, quiero información para una cita.`)}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp de ${business.nombre}`}
          className={`fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#178a45] ${focusCls}`}
        >
          <IconWhatsApp />
        </a>
      )}
    </main>
  );
}
