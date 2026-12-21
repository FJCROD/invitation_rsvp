"use client";

import { useEffect, useMemo, useState } from "react";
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
import type { BusyRange, PublicData } from "@/lib/fiesco/types";

const inputCls =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-neutral-900";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wider text-neutral-500";

export default function FiescoPublic() {
  const [data, setData] = useState<PublicData | null>(null);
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
    loadPublicData().then(async (loaded) => {
      if (!alive) return;
      setData(loaded);
      if (loaded.services[0]) setServiceId(loaded.services[0].id);
      const today = dateInTz(new Date(), loaded.business.zona_horaria);
      const ranges = await loadBusyRanges(
        today,
        addDays(today, loaded.business.dias_maximos_apartar),
      );
      if (alive) setBusy(ranges);
    });
    return () => {
      alive = false;
    };
  }, []);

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

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-neutral-200">
        <p className="text-sm uppercase tracking-widest">Fiesco Studio…</p>
      </main>
    );
  }

  const { business } = data;
  const gallery =
    galleryFilter === "todas"
      ? data.gallery
      : data.gallery.filter((g) => g.categoria === galleryFilter);
  const todayPromos = data.promotions.filter((p) => {
    const today = dateInTz(new Date(), business.zona_horaria);
    return (
      (!p.vigencia_inicio || p.vigencia_inicio <= today) &&
      (!p.vigencia_fin || p.vigencia_fin >= today)
    );
  });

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
        await loadBusyRanges(today, addDays(today, business.dias_maximos_apartar)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo apartar la cita.");
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappAppointmentMessage = confirmed
    ? `Hola Fiesco Studio, soy ${name}. Aparté una cita desde la página: ${confirmed.serviceName} con ${confirmed.barberName} el ${formatDateLong(confirmed.date)} a las ${confirmed.time}. ¿Me la confirman?`
    : "";

  return (
    <main className="min-h-screen bg-white text-neutral-900">
      {data.configWarning && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          {data.configWarning}
        </div>
      )}

      {/* Portada */}
      <header className="bg-neutral-950 px-5 pb-14 pt-10 text-center text-white">
        <p className="text-[0.65rem] uppercase tracking-[0.35em] text-neutral-400">
          Barbería Premium · Cuautitlán Izcalli
        </p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-wide sm:text-6xl">
          FIESCO
        </h1>
        <p className="mt-1 text-sm uppercase tracking-[0.5em] text-neutral-300">Studio</p>
        <p className="mx-auto mt-5 max-w-md text-sm text-neutral-300">
          Cortes · Barba · Experiencia. Atención enfocada en calidad y detalle.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a
            href="#citas"
            className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200"
          >
            Agendar cita
          </a>
          {business.instagram && (
            <a
              href={business.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-neutral-600 px-7 py-3 text-sm font-semibold text-white transition hover:border-white"
            >
              Instagram
            </a>
          )}
        </div>
      </header>

      {/* Dinámicas */}
      {todayPromos.length > 0 && (
        <section className="mx-auto max-w-5xl px-5 py-10">
          <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
            Dinámicas del momento
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {todayPromos.map((p) => (
              <article key={p.id} className="rounded-2xl bg-neutral-950 p-5 text-white">
                <h3 className="font-display text-2xl">{p.titulo}</h3>
                {p.descripcion && (
                  <p className="mt-1 text-sm text-neutral-300">{p.descripcion}</p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Servicios */}
      <section className="mx-auto max-w-5xl px-5 py-6">
        <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
          Servicios
        </h2>
        <div className="mt-4 divide-y divide-neutral-200">
          {data.services.map((s) => (
            <div key={s.id} className="flex items-baseline justify-between gap-4 py-4">
              <div>
                <h3 className="font-semibold">{s.nombre}</h3>
                {s.descripcion && (
                  <p className="text-sm text-neutral-500">{s.descripcion}</p>
                )}
                <p className="text-xs text-neutral-400">{s.duracion_minutos} min</p>
              </div>
              <p className="font-display text-2xl">{formatPrice(s.precio)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Citas */}
      <section id="citas" className="bg-neutral-50 px-5 py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center font-display text-4xl">Agenda tu cita</h2>
          <p className="mt-2 text-center text-sm text-neutral-500">
            Elige servicio, barbero y horario. Tu cita queda apartada y el studio
            te la confirma por WhatsApp.
          </p>

          {confirmed ? (
            <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6 text-center">
              <p className="text-3xl">✓</p>
              <h3 className="mt-2 text-xl font-semibold">Cita apartada</h3>
              <p className="mt-2 text-sm text-neutral-600">
                {confirmed.serviceName} con {confirmed.barberName}
                <br />
                <span className="capitalize">{formatDateLong(confirmed.date)}</span> a
                las {confirmed.time}
              </p>
              <p className="mt-3 text-sm text-neutral-500">
                Falta que el studio te la confirme por WhatsApp.
              </p>
              {business.whatsapp && (
                <a
                  href={waLink(business.whatsapp, whatsappAppointmentMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-block rounded-full bg-[#25D366] px-7 py-3 text-sm font-semibold text-white"
                >
                  Enviar cita por WhatsApp
                </a>
              )}
              <div>
                <button
                  onClick={() => {
                    setConfirmed(null);
                    setTime("");
                  }}
                  className="mt-4 text-sm font-medium text-neutral-500 underline"
                >
                  Apartar otra cita
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="f-service">Servicio</label>
                  <select
                    id="f-service"
                    className={inputCls}
                    value={service?.id ?? ""}
                    onChange={(e) => {
                      setServiceId(e.target.value);
                      setTime("");
                    }}
                  >
                    {data.services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre} · {formatPrice(s.precio)} · {s.duracion_minutos} min
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="f-barber">Barbero</label>
                  <select
                    id="f-barber"
                    className={inputCls}
                    value={barberId}
                    onChange={(e) => {
                      setBarberId(e.target.value);
                      setTime("");
                    }}
                  >
                    <option value="any">Sin preferencia</option>
                    {data.barbers.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nombre}
                        {b.especialidad ? ` — ${b.especialidad}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className={`${labelCls} mt-6`}>Fecha</p>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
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
                  return (
                    <button
                      key={d.date}
                      disabled={!d.available}
                      onClick={() => {
                        setDate(d.date);
                        setTime("");
                      }}
                      className={`rounded-xl border px-1 py-2 text-center transition ${
                        !d.available
                          ? "cursor-not-allowed border-neutral-100 bg-neutral-50 text-neutral-300"
                          : date === d.date
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-200 bg-white hover:border-neutral-950"
                      }`}
                    >
                      <span className="block text-[0.65rem] uppercase">{weekday}</span>
                      <span
                        className={`block text-lg font-bold leading-tight ${!d.available ? "line-through" : ""}`}
                      >
                        {dayNum}
                      </span>
                      <span className="block text-[0.65rem] uppercase">
                        {d.available ? month : d.reason}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className={`${labelCls} mt-6`}>Hora</p>
              {selectedDay && selectedDay.slots.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedDay.slots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => setTime(slot.time)}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                        time === slot.time
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-300 hover:border-neutral-950"
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-neutral-500">
                  Sin horarios disponibles este día.
                  {nextAvailable && nextAvailable.date !== date && (
                    <>
                      {" "}
                      <button
                        className="font-semibold text-neutral-900 underline"
                        onClick={() => setDate(nextAvailable.date)}
                      >
                        Ver el siguiente día con lugares
                      </button>
                    </>
                  )}
                </p>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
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

              <label className="mt-4 flex items-start gap-2 text-sm text-neutral-600">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-neutral-950"
                  checked={accepts}
                  onChange={(e) => setAccepts(e.target.checked)}
                />
                Acepto que me contacten por WhatsApp para confirmar mi cita.
              </label>

              {error && (
                <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                onClick={submit}
                disabled={submitting || !time}
                className="mt-6 w-full rounded-full bg-neutral-950 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? "Apartando…" : "Apartar cita"}
              </button>
              {service && date && time && (
                <p className="mt-3 text-center text-sm text-neutral-500">
                  {service.nombre} · {formatPrice(service.precio)} ·{" "}
                  <span className="capitalize">{formatDateLong(date)}</span> {time}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Barberos */}
      <section className="mx-auto max-w-5xl px-5 py-10">
        <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
          El equipo
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {data.barbers.map((b) => (
            <article key={b.id} className="rounded-2xl border border-neutral-200 p-5 text-center">
              {b.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={b.foto_url}
                  alt={b.nombre}
                  className="mx-auto h-24 w-24 rounded-full object-cover"
                />
              ) : (
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-neutral-950 font-display text-3xl text-white">
                  {b.nombre.charAt(0)}
                </div>
              )}
              <h3 className="mt-3 font-semibold">{b.nombre}</h3>
              {b.especialidad && (
                <p className="text-sm text-neutral-500">{b.especialidad}</p>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Galería */}
      {data.gallery.length > 0 && (
        <section className="mx-auto max-w-5xl px-5 py-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
            Galería de resultados
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {["todas", "cortes", "barba", "studio"].map((cat) => (
              <button
                key={cat}
                onClick={() => setGalleryFilter(cat)}
                className={`rounded-full border px-4 py-1.5 text-sm capitalize transition ${
                  galleryFilter === cat
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-300 hover:border-neutral-950"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((g) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={g.id}
                src={g.foto_url}
                alt={`Resultado ${g.categoria} en Fiesco Studio`}
                loading="lazy"
                className="aspect-square w-full rounded-2xl bg-neutral-100 object-cover"
              />
            ))}
          </div>
        </section>
      )}

      {/* Productos */}
      {data.products.length > 0 && (
        <section className="mx-auto max-w-5xl px-5 py-10">
          <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
            Productos
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.products.map((p) => (
              <article key={p.id} className="rounded-2xl border border-neutral-200 p-5">
                {p.foto_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.foto_url}
                    alt={p.nombre}
                    className="mb-3 aspect-square w-full rounded-xl object-cover"
                  />
                )}
                <h3 className="font-semibold">{p.nombre}</h3>
                {p.descripcion && (
                  <p className="mt-1 text-sm text-neutral-500">{p.descripcion}</p>
                )}
                <p className="mt-2 font-display text-2xl">{formatPrice(p.precio)}</p>
                {p.disponible && business.whatsapp ? (
                  <a
                    href={waLink(
                      business.whatsapp,
                      `Hola Fiesco Studio, quiero apartar: ${p.nombre} (${formatPrice(p.precio)}). ¿Sigue disponible?`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block rounded-full bg-neutral-950 px-5 py-2 text-sm font-semibold text-white"
                  >
                    Apartar por WhatsApp
                  </a>
                ) : (
                  <p className="mt-3 text-sm font-medium text-neutral-400">
                    {p.disponible ? "Disponible en el studio" : "Agotado por ahora"}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Reseñas + ubicación */}
      <section className="bg-neutral-950 px-5 py-12 text-white">
        <div className="mx-auto grid max-w-5xl gap-10 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-400">
              Reseñas
            </h2>
            <p className="mt-3 text-sm text-neutral-300">
              Mira lo que dicen nuestros clientes en Google.
            </p>
            {business.url_resenas_google ? (
              <a
                href={business.url_resenas_google}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-neutral-950"
              >
                Ver reseñas en Google
              </a>
            ) : (
              <p className="mt-4 text-sm text-neutral-500">
                Enlace de reseñas por configurar en el panel.
              </p>
            )}
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-400">
              Ubicación y redes
            </h2>
            {business.direccion && (
              <p className="mt-3 text-sm text-neutral-300">{business.direccion}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {business.url_mapa && (
                <a href={business.url_mapa} target="_blank" rel="noreferrer" className="rounded-full border border-neutral-600 px-5 py-2 text-sm font-medium hover:border-white">
                  Cómo llegar
                </a>
              )}
              {business.instagram && (
                <a href={business.instagram} target="_blank" rel="noreferrer" className="rounded-full border border-neutral-600 px-5 py-2 text-sm font-medium hover:border-white">
                  Instagram
                </a>
              )}
              {business.facebook && (
                <a href={business.facebook} target="_blank" rel="noreferrer" className="rounded-full border border-neutral-600 px-5 py-2 text-sm font-medium hover:border-white">
                  Facebook
                </a>
              )}
              {business.tiktok && (
                <a href={business.tiktok} target="_blank" rel="noreferrer" className="rounded-full border border-neutral-600 px-5 py-2 text-sm font-medium hover:border-white">
                  TikTok
                </a>
              )}
            </div>
            <p className="mt-6 text-xs text-neutral-500">
              <a href="/fiesco-studio/admin" className="underline">
                Soy el negocio
              </a>
            </p>
          </div>
        </div>
      </section>

      {business.whatsapp && (
        <a
          href={waLink(business.whatsapp, "Hola Fiesco Studio, quiero información para una cita.")}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp de Fiesco Studio"
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-2xl text-white shadow-lg"
        >
          ✆
        </a>
      )}
    </main>
  );
}
