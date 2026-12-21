"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { addDays, dateInTz, zonedToUtc } from "@/lib/fiesco/availability";
import {
  formatDateLong,
  formatPrice,
  getFiescoSupabase,
  isFiescoDbConfigured,
  waLink,
} from "@/lib/fiesco/data";
import type {
  Appointment,
  AppointmentBlock,
  Barber,
  BarberSchedule,
  Business,
  BusinessHour,
  GalleryItem,
  Product,
  Promotion,
  Service,
  SpecialClosure,
} from "@/lib/fiesco/types";
import { FIESCO_SLUG } from "@/lib/fiesco/types";

const inputCls =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-900";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wider text-neutral-500";
const btnCls =
  "rounded-full bg-neutral-950 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40";
const btnGhost =
  "rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-medium hover:border-neutral-950 disabled:opacity-40";
const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const STATUS_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  completada: "Completada",
  no_llego: "No llegó",
};

type Tab = "citas" | "recordatorios" | "servicios" | "barberos" | "pagina";

export default function FiescoAdmin() {
  const supabase = getFiescoSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [business, setBusiness] = useState<Business | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("citas");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blocks, setBlocks] = useState<AppointmentBlock[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [schedules, setSchedules] = useState<BarberSchedule[]>([]);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [closures, setClosures] = useState<SpecialClosure[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!supabase) {
      setAuthChecked(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecked(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setAuthChecked(true);
    });
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  const reload = useCallback(async () => {
    if (!supabase || !session) return;
    const { data: profile } = await supabase
      .from("profiles")
      .select("business_id, rol")
      .eq("id", session.user.id)
      .maybeSingle();
    if (!profile) {
      setProfileError(
        "Tu usuario aún no tiene perfil de negocio. Pide que te agreguen en la tabla profiles (ver docs/fiesco-studio.md).",
      );
      return;
    }
    setProfileError(null);
    const bizId = profile.business_id as string;
    const { data: biz } = await supabase
      .from("businesses")
      .select("*")
      .eq("id", bizId)
      .maybeSingle();
    if (biz) setBusiness(biz as Business);

    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from.getTime() + 21 * 24 * 3600_000);
    const [appt, blk, svc, bar, sch, hrs, clo, pro, gal, prod] = await Promise.all([
      supabase.from("appointments").select("*").eq("business_id", bizId)
        .gte("inicio", from.toISOString()).lt("inicio", to.toISOString())
        .order("inicio"),
      supabase.from("appointment_blocks").select("*").eq("business_id", bizId)
        .gte("fin", from.toISOString()).order("inicio"),
      supabase.from("services").select("*").eq("business_id", bizId).order("orden"),
      supabase.from("barbers").select("*").eq("business_id", bizId).order("orden"),
      supabase.from("barber_schedules").select("*").eq("business_id", bizId),
      supabase.from("business_hours").select("*").eq("business_id", bizId).order("dia_semana"),
      supabase.from("special_closures").select("*").eq("business_id", bizId).order("fecha_inicio"),
      supabase.from("promotions").select("*").eq("business_id", bizId).order("orden"),
      supabase.from("gallery_items").select("*").eq("business_id", bizId).order("orden"),
      supabase.from("products").select("*").eq("business_id", bizId).order("orden"),
    ]);
    setAppointments((appt.data ?? []) as Appointment[]);
    setBlocks((blk.data ?? []) as AppointmentBlock[]);
    setServices((svc.data ?? []) as Service[]);
    setBarbers((bar.data ?? []) as Barber[]);
    setSchedules((sch.data ?? []) as BarberSchedule[]);
    setHours((hrs.data ?? []) as BusinessHour[]);
    setClosures((clo.data ?? []) as SpecialClosure[]);
    setPromotions((pro.data ?? []) as Promotion[]);
    setGallery((gal.data ?? []) as GalleryItem[]);
    setProducts((prod.data ?? []) as Product[]);
  }, [supabase, session]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function run(action: () => Promise<{ error: { message: string } | null }>, ok: string) {
    setError(null);
    setMessage(null);
    const { error: err } = await action();
    if (err) {
      setError(err.message);
      return false;
    }
    setMessage(ok);
    await reload();
    return true;
  }

  if (!isFiescoDbConfigured || !supabase) {
    return (
      <Shell>
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
          <h1 className="text-lg font-semibold">Configuración pendiente</h1>
          <p className="mt-2">
            Conecta Supabase (variables NEXT_PUBLIC_SUPABASE_URL y
            NEXT_PUBLIC_SUPABASE_ANON_KEY), corre{" "}
            <code>supabase/fiesco-studio.sql</code> y crea el usuario administrador.
            Los pasos exactos están en <code>docs/fiesco-studio.md</code> del repo.
          </p>
        </div>
      </Shell>
    );
  }

  if (!authChecked) return <Shell><p className="text-sm text-neutral-500">Cargando…</p></Shell>;

  if (!session) {
    return (
      <Shell>
        <form
          className="mx-auto max-w-sm rounded-2xl border border-neutral-200 bg-white p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const { error: err } = await supabase.auth.signInWithPassword({ email, password });
            if (err) setError("Correo o contraseña incorrectos.");
          }}
        >
          <h1 className="font-display text-3xl">Fiesco Studio</h1>
          <p className="mt-1 text-sm text-neutral-500">Panel del negocio</p>
          <div className="mt-5">
            <label className={labelCls}>Correo</label>
            <input className={inputCls} type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div className="mt-3">
            <label className={labelCls}>Contraseña</label>
            <input className={inputCls} type="password" required value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button className={`${btnCls} mt-5 w-full py-3`} type="submit">Entrar</button>
        </form>
      </Shell>
    );
  }

  if (profileError || !business) {
    return (
      <Shell>
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900">
          {profileError ?? "Cargando tu negocio…"}
        </div>
        <button className={`${btnGhost} mt-4`} onClick={() => supabase.auth.signOut()}>
          Cerrar sesión
        </button>
      </Shell>
    );
  }

  const tz = business.zona_horaria;
  const today = dateInTz(new Date(), tz);
  const tomorrow = addDays(today, 1);
  const barberName = (id: string) => barbers.find((b) => b.id === id)?.nombre ?? "—";
  const serviceName = (id: string | null) =>
    services.find((s) => s.id === id)?.nombre ?? "Servicio";
  const localDate = (iso: string) => dateInTz(new Date(iso), tz);
  const localTime = (iso: string) =>
    new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz,
    }).format(new Date(iso));

  const tomorrowAppointments = appointments.filter(
    (a) =>
      localDate(a.inicio) === tomorrow &&
      (a.estado === "pendiente" || a.estado === "confirmada"),
  );
  const sentCount = tomorrowAppointments.filter((a) => a.recordatorio_enviado_en).length;
  const todayCount = appointments.filter(
    (a) => localDate(a.inicio) === today && a.estado !== "cancelada",
  ).length;

  return (
    <Shell>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-neutral-500">
            Panel del negocio
          </p>
          <h1 className="font-display text-4xl">{business.nombre}</h1>
          <p className="text-sm text-neutral-500">
            {todayCount} citas hoy · {tomorrowAppointments.length} mañana ·{" "}
            {blocks.length} bloqueos próximos
          </p>
        </div>
        <div className="flex gap-2">
          <a className={btnGhost} href="/fiesco-studio">Ver página</a>
          <button className={btnGhost} onClick={() => supabase.auth.signOut()}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <nav className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ["citas", "Citas"],
            ["recordatorios", `Recordatorios de mañana (${tomorrowAppointments.length - sentCount} por enviar)`],
            ["servicios", "Servicios y precios"],
            ["barberos", "Barberos y horarios"],
            ["pagina", "Página"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              tab === key
                ? "border-neutral-950 bg-neutral-950 text-white"
                : "border-neutral-300 hover:border-neutral-950"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>
      )}
      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="mt-6">
        {tab === "citas" && (
          <AppointmentsTab
            business={business}
            appointments={appointments}
            blocks={blocks}
            barbers={barbers}
            services={services}
            today={today}
            localDate={localDate}
            localTime={localTime}
            barberName={barberName}
            serviceName={serviceName}
            run={run}
            supabase={supabase}
          />
        )}
        {tab === "recordatorios" && (
          <section className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="text-lg font-semibold">Recordatorios de mañana · manuales</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {sentCount} enviados · {tomorrowAppointments.length - sentCount} por enviar.
              Toca “Recordar por WhatsApp”, envía el mensaje ya escrito y marca enviado.
            </p>
            <div className="mt-4 divide-y divide-neutral-100">
              {tomorrowAppointments.length === 0 && (
                <p className="py-4 text-sm text-neutral-500">No hay citas para mañana.</p>
              )}
              {tomorrowAppointments.map((a) => {
                const msg = `Hola ${a.cliente_nombre}, te recordamos tu cita en ${business.nombre} mañana ${formatDateLong(tomorrow)} a las ${localTime(a.inicio)} para ${serviceName(a.service_id)} con ${barberName(a.barber_id)}. ¿Nos confirmas?`;
                return (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium">
                        {localTime(a.inicio)} · {a.cliente_nombre}
                      </p>
                      <p className="text-sm text-neutral-500">
                        {serviceName(a.service_id)} con {barberName(a.barber_id)} ·{" "}
                        {STATUS_LABEL[a.estado]}
                        {a.recordatorio_enviado_en ? " · Recordatorio enviado ✓" : ""}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <a
                        className="rounded-full bg-[#25D366] px-4 py-1.5 text-sm font-semibold text-white"
                        href={waLink(a.cliente_telefono, msg)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Recordar por WhatsApp
                      </a>
                      <button
                        className={btnGhost}
                        onClick={() =>
                          run(
                            async () =>
                              supabase
                                .from("appointments")
                                .update({
                                  recordatorio_enviado_en: a.recordatorio_enviado_en
                                    ? null
                                    : new Date().toISOString(),
                                })
                                .eq("id", a.id),
                            a.recordatorio_enviado_en
                              ? "Recordatorio desmarcado."
                              : "Recordatorio marcado como enviado.",
                          )
                        }
                      >
                        {a.recordatorio_enviado_en ? "Desmarcar" : "Marcar enviado"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
        {tab === "servicios" && (
          <ServicesTab business={business} services={services} run={run} supabase={supabase} />
        )}
        {tab === "barberos" && (
          <BarbersTab
            business={business}
            barbers={barbers}
            schedules={schedules}
            hours={hours}
            closures={closures}
            run={run}
            supabase={supabase}
            setBusiness={setBusiness}
          />
        )}
        {tab === "pagina" && (
          <PageTab
            business={business}
            promotions={promotions}
            gallery={gallery}
            products={products}
            run={run}
            supabase={supabase}
            setBusiness={setBusiness}
          />
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-8 text-neutral-900">
      <div className="mx-auto max-w-5xl">{children}</div>
    </main>
  );
}

type RunFn = (
  action: () => Promise<{ error: { message: string } | null }>,
  ok: string,
) => Promise<boolean>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Sb = any;

function AppointmentsTab(props: {
  business: Business;
  appointments: Appointment[];
  blocks: AppointmentBlock[];
  barbers: Barber[];
  services: Service[];
  today: string;
  localDate: (iso: string) => string;
  localTime: (iso: string) => string;
  barberName: (id: string) => string;
  serviceName: (id: string | null) => string;
  run: RunFn;
  supabase: Sb;
}) {
  const { business, appointments, blocks, barbers, services, run, supabase } = props;
  const [manual, setManual] = useState({
    barber_id: "", service_id: "", fecha: props.today, hora: "12:00",
    nombre: "", telefono: "",
  });
  const [block, setBlock] = useState({
    barber_id: "", fecha: props.today, inicio: "14:00", fin: "15:00",
    motivo: "Cita fuera de plataforma",
  });

  const days = Array.from({ length: 7 }, (_, i) => addDays(props.today, i));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Calendario · próximos 7 días</h2>
        {days.map((day) => {
          const dayAppts = appointments.filter((a) => props.localDate(a.inicio) === day);
          const dayBlocks = blocks.filter((b) => props.localDate(b.inicio) === day);
          return (
            <div key={day} className="mt-4">
              <h3 className="text-sm font-bold capitalize">
                {new Intl.DateTimeFormat("es-MX", {
                  weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
                }).format(new Date(`${day}T12:00:00Z`))}
              </h3>
              {dayAppts.length === 0 && dayBlocks.length === 0 && (
                <p className="text-sm text-neutral-400">Sin citas.</p>
              )}
              <div className="divide-y divide-neutral-100">
                {dayAppts.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="font-medium">
                        {props.localTime(a.inicio)}–{props.localTime(a.fin)} · {a.cliente_nombre}
                        <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs">
                          {STATUS_LABEL[a.estado]}
                        </span>
                        {a.origen === "manual" && (
                          <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs">Manual</span>
                        )}
                      </p>
                      <p className="text-sm text-neutral-500">
                        {props.serviceName(a.service_id)} con {props.barberName(a.barber_id)} · {a.cliente_telefono}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(["confirmada", "completada", "no_llego", "cancelada"] as const).map((st) => (
                        <button
                          key={st}
                          className={btnGhost}
                          disabled={a.estado === st}
                          onClick={() =>
                            run(
                              async () => supabase.from("appointments").update({ estado: st }).eq("id", a.id),
                              `Cita marcada como ${STATUS_LABEL[st].toLowerCase()}.`,
                            )
                          }
                        >
                          {STATUS_LABEL[st]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {dayBlocks.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <p className="text-sm text-neutral-600">
                      ⛔ {props.localTime(b.inicio)}–{props.localTime(b.fin)} ·{" "}
                      {b.barber_id ? props.barberName(b.barber_id) : "Todo el negocio"} · {b.motivo}
                    </p>
                    <button
                      className={btnGhost}
                      onClick={() =>
                        run(async () => supabase.from("appointment_blocks").delete().eq("id", b.id),
                          "Bloqueo eliminado.")
                      }
                    >
                      Quitar bloqueo
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          className="rounded-2xl border border-neutral-200 bg-white p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const svc = services.find((s) => s.id === manual.service_id);
            const start = zonedToUtc(manual.fecha, manual.hora, business.zona_horaria);
            const end = new Date(start.getTime() + (svc?.duracion_minutos ?? 45) * 60_000);
            const ok = await run(
              async () =>
                supabase.from("appointments").insert({
                  business_id: business.id,
                  barber_id: manual.barber_id || barbers[0]?.id,
                  service_id: manual.service_id || null,
                  cliente_nombre: manual.nombre,
                  cliente_telefono: manual.telefono.replace(/\D/g, "").slice(-10),
                  inicio: start.toISOString(),
                  fin: end.toISOString(),
                  estado: "confirmada",
                  origen: "manual",
                  acepta_whatsapp: true,
                }),
              "Cita manual guardada; ese horario ya no se ofrece en la página.",
            );
            if (ok) setManual({ ...manual, nombre: "", telefono: "" });
          }}
        >
          <h2 className="text-lg font-semibold">Agregar cita manual</h2>
          <p className="text-sm text-neutral-500">Cliente que agendó por teléfono o WhatsApp.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Barbero</label>
              <select className={inputCls} required value={manual.barber_id}
                onChange={(e) => setManual({ ...manual, barber_id: e.target.value })}>
                <option value="">Elige…</option>
                {barbers.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Servicio</label>
              <select className={inputCls} value={manual.service_id}
                onChange={(e) => setManual({ ...manual, service_id: e.target.value })}>
                <option value="">Sin servicio / 45 min</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.nombre} · {s.duracion_minutos} min</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Fecha</label>
              <input className={inputCls} type="date" required value={manual.fecha}
                onChange={(e) => setManual({ ...manual, fecha: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Hora</label>
              <input className={inputCls} type="time" required value={manual.hora}
                onChange={(e) => setManual({ ...manual, hora: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Cliente</label>
              <input className={inputCls} required value={manual.nombre}
                onChange={(e) => setManual({ ...manual, nombre: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Teléfono</label>
              <input className={inputCls} required value={manual.telefono} inputMode="tel"
                onChange={(e) => setManual({ ...manual, telefono: e.target.value })} />
            </div>
          </div>
          <button className={`${btnCls} mt-4`} type="submit">Guardar cita manual</button>
        </form>

        <form
          className="rounded-2xl border border-neutral-200 bg-white p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const start = zonedToUtc(block.fecha, block.inicio, business.zona_horaria);
            const end = zonedToUtc(block.fecha, block.fin, business.zona_horaria);
            await run(
              async () =>
                supabase.from("appointment_blocks").insert({
                  business_id: business.id,
                  barber_id: block.barber_id || null,
                  inicio: start.toISOString(),
                  fin: end.toISOString(),
                  motivo: block.motivo,
                }),
              "Horario bloqueado; ya no se ofrece en la página.",
            );
          }}
        >
          <h2 className="text-lg font-semibold">Bloquear horario</h2>
          <p className="text-sm text-neutral-500">
            Para citas fuera de plataforma, descanso, comida o día libre.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Barbero</label>
              <select className={inputCls} value={block.barber_id}
                onChange={(e) => setBlock({ ...block, barber_id: e.target.value })}>
                <option value="">Todo el negocio</option>
                {barbers.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Motivo</label>
              <select className={inputCls} value={block.motivo}
                onChange={(e) => setBlock({ ...block, motivo: e.target.value })}>
                <option>Cita fuera de plataforma</option>
                <option>Descanso</option>
                <option>Comida</option>
                <option>Día libre</option>
                <option>Otro</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Fecha</label>
              <input className={inputCls} type="date" required value={block.fecha}
                onChange={(e) => setBlock({ ...block, fecha: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls}>Desde</label>
                <input className={inputCls} type="time" required value={block.inicio}
                  onChange={(e) => setBlock({ ...block, inicio: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Hasta</label>
                <input className={inputCls} type="time" required value={block.fin}
                  onChange={(e) => setBlock({ ...block, fin: e.target.value })} />
              </div>
            </div>
          </div>
          <button className={`${btnCls} mt-4`} type="submit">Bloquear</button>
        </form>
      </div>
    </div>
  );
}

function ServicesTab(props: { business: Business; services: Service[]; run: RunFn; supabase: Sb }) {
  const { business, services, run, supabase } = props;
  const [drafts, setDrafts] = useState<Record<string, Service>>({});
  const [newService, setNewService] = useState({ nombre: "", descripcion: "", precio: 250, duracion_minutos: 45 });
  const draft = (s: Service) => drafts[s.id] ?? s;
  const set = (s: Service, patch: Partial<Service>) =>
    setDrafts({ ...drafts, [s.id]: { ...draft(s), ...patch } });

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Servicios y precios</h2>
      <div className="mt-4 space-y-3">
        {services.map((s) => {
          const d = draft(s);
          return (
            <div key={s.id} className="grid items-end gap-2 rounded-xl border border-neutral-100 p-3 sm:grid-cols-[1fr_110px_110px_auto]">
              <div>
                <label className={labelCls}>Nombre</label>
                <input className={inputCls} value={d.nombre}
                  onChange={(e) => set(s, { nombre: e.target.value })} />
                <input className={`${inputCls} mt-2`} value={d.descripcion ?? ""}
                  placeholder="Descripción"
                  onChange={(e) => set(s, { descripcion: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Precio $</label>
                <input className={inputCls} type="number" min={0} value={d.precio}
                  onChange={(e) => set(s, { precio: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>Minutos</label>
                <input className={inputCls} type="number" min={5} step={5} value={d.duracion_minutos}
                  onChange={(e) => set(s, { duracion_minutos: Number(e.target.value) })} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button className={btnCls}
                  onClick={() => run(async () => supabase.from("services").update({
                    nombre: d.nombre, descripcion: d.descripcion || null,
                    precio: d.precio, duracion_minutos: d.duracion_minutos,
                  }).eq("id", s.id), "Servicio actualizado.")}>
                  Guardar
                </button>
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("services")
                    .update({ activo: !s.activo }).eq("id", s.id),
                    s.activo ? "Servicio desactivado." : "Servicio activado.")}>
                  {s.activo ? "Desactivar" : "Activar"}
                </button>
                <button className={btnGhost}
                  onClick={() => {
                    if (confirm(`¿Eliminar ${s.nombre}?`))
                      run(async () => supabase.from("services").delete().eq("id", s.id),
                        "Servicio eliminado.");
                  }}>
                  Eliminar
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <form
        className="mt-5 grid items-end gap-2 rounded-xl bg-neutral-50 p-3 sm:grid-cols-[1fr_110px_110px_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(
            async () => supabase.from("services").insert({
              business_id: business.id, ...newService,
              descripcion: newService.descripcion || null,
              orden: services.length + 1,
            }),
            "Servicio agregado.",
          );
          if (ok) setNewService({ nombre: "", descripcion: "", precio: 250, duracion_minutos: 45 });
        }}
      >
        <div>
          <label className={labelCls}>Nuevo servicio</label>
          <input className={inputCls} required value={newService.nombre}
            onChange={(e) => setNewService({ ...newService, nombre: e.target.value })} />
        </div>
        <div>
          <label className={labelCls}>Precio $</label>
          <input className={inputCls} type="number" min={0} value={newService.precio}
            onChange={(e) => setNewService({ ...newService, precio: Number(e.target.value) })} />
        </div>
        <div>
          <label className={labelCls}>Minutos</label>
          <input className={inputCls} type="number" min={5} step={5} value={newService.duracion_minutos}
            onChange={(e) => setNewService({ ...newService, duracion_minutos: Number(e.target.value) })} />
        </div>
        <button className={btnCls} type="submit">Agregar</button>
      </form>
    </section>
  );
}

function BarbersTab(props: {
  business: Business;
  barbers: Barber[];
  schedules: BarberSchedule[];
  hours: BusinessHour[];
  closures: SpecialClosure[];
  run: RunFn;
  supabase: Sb;
  setBusiness: (b: Business) => void;
}) {
  const { business, barbers, run, supabase } = props;
  const [newBarber, setNewBarber] = useState({ nombre: "", especialidad: "" });
  const [closure, setClosure] = useState({ fecha_inicio: "", fecha_fin: "", motivo: "Vacaciones" });
  const [settings, setSettings] = useState({
    anticipacion_minima_horas: business.anticipacion_minima_horas,
    dias_maximos_apartar: business.dias_maximos_apartar,
  });
  const [hourDrafts, setHourDrafts] = useState<Record<number, BusinessHour>>({});
  const [schedDrafts, setSchedDrafts] = useState<Record<string, BarberSchedule>>({});

  const hourFor = (dia: number): BusinessHour =>
    hourDrafts[dia] ??
    props.hours.find((h) => h.dia_semana === dia) ?? {
      id: "", business_id: business.id, dia_semana: dia,
      abierto: dia !== 0, hora_apertura: "10:00", hora_cierre: "20:00",
    };
  const schedFor = (barberId: string, dia: number): BarberSchedule =>
    schedDrafts[`${barberId}-${dia}`] ??
    props.schedules.find((s) => s.barber_id === barberId && s.dia_semana === dia) ?? {
      id: "", business_id: business.id, barber_id: barberId, dia_semana: dia,
      trabaja: false, hora_entrada: "10:00", hora_salida: "19:00",
      comida_inicio: "14:00", comida_fin: "15:00",
    };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Barberos</h2>
        <div className="mt-3 space-y-2">
          {barbers.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-100 p-3">
              <div>
                <p className="font-medium">{b.nombre} {!b.activo && <span className="text-xs text-neutral-400">(inactivo)</span>}</p>
                <p className="text-sm text-neutral-500">{b.especialidad}</p>
              </div>
              <div className="flex gap-1.5">
                <button className={btnGhost}
                  onClick={() => {
                    const nombre = prompt("Nombre del barbero", b.nombre);
                    if (!nombre) return;
                    const especialidad = prompt("Especialidad", b.especialidad ?? "") ?? "";
                    run(async () => supabase.from("barbers")
                      .update({ nombre, especialidad: especialidad || null }).eq("id", b.id),
                      "Barbero actualizado.");
                  }}>
                  Editar
                </button>
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("barbers")
                    .update({ activo: !b.activo }).eq("id", b.id),
                    b.activo ? "Barbero desactivado." : "Barbero activado.")}>
                  {b.activo ? "Desactivar" : "Activar"}
                </button>
              </div>
            </div>
          ))}
        </div>
        <form
          className="mt-4 grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              async () => supabase.from("barbers").insert({
                business_id: business.id, nombre: newBarber.nombre,
                especialidad: newBarber.especialidad || null, orden: barbers.length + 1,
              }),
              "Barbero agregado. Ahora marca sus días y turno abajo.",
            );
            if (ok) setNewBarber({ nombre: "", especialidad: "" });
          }}
        >
          <div>
            <label className={labelCls}>Nuevo barbero</label>
            <input className={inputCls} required value={newBarber.nombre}
              onChange={(e) => setNewBarber({ ...newBarber, nombre: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Especialidad</label>
            <input className={inputCls} value={newBarber.especialidad}
              onChange={(e) => setNewBarber({ ...newBarber, especialidad: e.target.value })} />
          </div>
          <button className={btnCls} type="submit">Agregar</button>
        </form>

        {barbers.map((b) => (
          <div key={`sched-${b.id}`} className="mt-6">
            <h3 className="font-semibold">Turno de {b.nombre}</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-neutral-500">
                    <th className="py-1">Día</th><th>Trabaja</th><th>Entrada</th>
                    <th>Salida</th><th>Comida desde</th><th>Comida hasta</th>
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((dayName, dia) => {
                    const s = schedFor(b.id, dia);
                    const set = (patch: Partial<BarberSchedule>) =>
                      setSchedDrafts({ ...schedDrafts, [`${b.id}-${dia}`]: { ...s, ...patch } });
                    const time = (v: string | null) => (v ?? "").slice(0, 5);
                    return (
                      <tr key={dia} className="border-t border-neutral-100">
                        <td className="py-1.5 font-medium">{dayName}</td>
                        <td>
                          <input type="checkbox" className="h-4 w-4 accent-neutral-950"
                            checked={s.trabaja}
                            onChange={(e) => set({ trabaja: e.target.checked })} />
                        </td>
                        {(["hora_entrada", "hora_salida", "comida_inicio", "comida_fin"] as const).map((field) => (
                          <td key={field}>
                            <input type="time" className="rounded border border-neutral-200 px-2 py-1"
                              disabled={!s.trabaja} value={time(s[field])}
                              onChange={(e) => set({ [field]: e.target.value || null })} />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button
              className={`${btnCls} mt-3`}
              onClick={() =>
                run(
                  async () =>
                    supabase.from("barber_schedules").upsert(
                      DAYS.map((_, dia) => {
                        const s = schedFor(b.id, dia);
                        return {
                          business_id: business.id, barber_id: b.id, dia_semana: dia,
                          trabaja: s.trabaja,
                          hora_entrada: s.trabaja ? s.hora_entrada : null,
                          hora_salida: s.trabaja ? s.hora_salida : null,
                          comida_inicio: s.trabaja ? s.comida_inicio : null,
                          comida_fin: s.trabaja ? s.comida_fin : null,
                        };
                      }),
                      { onConflict: "barber_id,dia_semana" },
                    ),
                  `Turno de ${b.nombre} guardado.`,
                )
              }
            >
              Guardar turno de {b.nombre}
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Horario de atención y reglas de apartado</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-neutral-500">
                <th className="py-1">Día</th><th>Abierto</th><th>Apertura</th><th>Cierre</th>
              </tr>
            </thead>
            <tbody>
              {DAYS.map((dayName, dia) => {
                const h = hourFor(dia);
                const set = (patch: Partial<BusinessHour>) =>
                  setHourDrafts({ ...hourDrafts, [dia]: { ...h, ...patch } });
                return (
                  <tr key={dia} className="border-t border-neutral-100">
                    <td className="py-1.5 font-medium">{dayName}</td>
                    <td>
                      <input type="checkbox" className="h-4 w-4 accent-neutral-950"
                        checked={h.abierto}
                        onChange={(e) => set({ abierto: e.target.checked })} />
                    </td>
                    <td>
                      <input type="time" className="rounded border border-neutral-200 px-2 py-1"
                        disabled={!h.abierto} value={(h.hora_apertura ?? "").slice(0, 5)}
                        onChange={(e) => set({ hora_apertura: e.target.value || null })} />
                    </td>
                    <td>
                      <input type="time" className="rounded border border-neutral-200 px-2 py-1"
                        disabled={!h.abierto} value={(h.hora_cierre ?? "").slice(0, 5)}
                        onChange={(e) => set({ hora_cierre: e.target.value || null })} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Anticipación mínima (horas)</label>
            <input className={inputCls} type="number" min={0} step={0.5}
              value={settings.anticipacion_minima_horas}
              onChange={(e) => setSettings({ ...settings, anticipacion_minima_horas: Number(e.target.value) })} />
          </div>
          <div>
            <label className={labelCls}>Días máximos para apartar</label>
            <input className={inputCls} type="number" min={1} max={60}
              value={settings.dias_maximos_apartar}
              onChange={(e) => setSettings({ ...settings, dias_maximos_apartar: Number(e.target.value) })} />
          </div>
        </div>
        <button
          className={`${btnCls} mt-4`}
          onClick={async () => {
            const okHours = await run(
              async () =>
                supabase.from("business_hours").upsert(
                  DAYS.map((_, dia) => {
                    const h = hourFor(dia);
                    return {
                      business_id: business.id, dia_semana: dia, abierto: h.abierto,
                      hora_apertura: h.abierto ? h.hora_apertura : null,
                      hora_cierre: h.abierto ? h.hora_cierre : null,
                    };
                  }),
                  { onConflict: "business_id,dia_semana" },
                ),
              "Horario guardado.",
            );
            if (!okHours) return;
            const okSettings = await run(
              async () => supabase.from("businesses").update(settings).eq("id", business.id),
              "Horario y reglas guardados.",
            );
            if (okSettings) props.setBusiness({ ...business, ...settings });
          }}
        >
          Guardar horario y reglas
        </button>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Cierres especiales</h2>
        <p className="text-sm text-neutral-500">Vacaciones, festivos o remodelación: esos días no se pueden apartar.</p>
        <div className="mt-3 space-y-2">
          {props.closures.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-100 p-3">
              <p className="text-sm">
                <strong>{c.motivo}</strong> · {c.fecha_inicio}
                {c.fecha_fin !== c.fecha_inicio ? ` a ${c.fecha_fin}` : ""}
              </p>
              <button className={btnGhost}
                onClick={() => run(async () => supabase.from("special_closures").delete().eq("id", c.id),
                  "Cierre eliminado.")}>
                Eliminar
              </button>
            </div>
          ))}
          {props.closures.length === 0 && <p className="text-sm text-neutral-400">Sin cierres marcados.</p>}
        </div>
        <form
          className="mt-4 grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              async () => supabase.from("special_closures").insert({
                business_id: business.id,
                fecha_inicio: closure.fecha_inicio,
                fecha_fin: closure.fecha_fin || closure.fecha_inicio,
                motivo: closure.motivo,
              }),
              "Cierre especial guardado.",
            );
            if (ok) setClosure({ fecha_inicio: "", fecha_fin: "", motivo: "Vacaciones" });
          }}
        >
          <div>
            <label className={labelCls}>Desde</label>
            <input className={inputCls} type="date" required value={closure.fecha_inicio}
              onChange={(e) => setClosure({ ...closure, fecha_inicio: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Hasta</label>
            <input className={inputCls} type="date" value={closure.fecha_fin}
              onChange={(e) => setClosure({ ...closure, fecha_fin: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Motivo</label>
            <input className={inputCls} required value={closure.motivo}
              onChange={(e) => setClosure({ ...closure, motivo: e.target.value })} />
          </div>
          <button className={btnCls} type="submit">Agregar cierre</button>
        </form>
      </section>
    </div>
  );
}

function PageTab(props: {
  business: Business;
  promotions: Promotion[];
  gallery: GalleryItem[];
  products: Product[];
  run: RunFn;
  supabase: Sb;
  setBusiness: (b: Business) => void;
}) {
  const { business, run, supabase } = props;
  const [biz, setBiz] = useState({
    whatsapp: business.whatsapp ?? "",
    direccion: business.direccion ?? "",
    url_mapa: business.url_mapa ?? "",
    url_resenas_google: business.url_resenas_google ?? "",
    instagram: business.instagram ?? "",
    facebook: business.facebook ?? "",
    tiktok: business.tiktok ?? "",
  });
  const [promo, setPromo] = useState({ titulo: "", descripcion: "" });
  const [product, setProduct] = useState({ nombre: "", descripcion: "", precio: 200 });
  const [galleryUrl, setGalleryUrl] = useState("");
  const [galleryCat, setGalleryCat] = useState("cortes");
  const [uploading, setUploading] = useState(false);

  const bizField = (label: string, key: keyof typeof biz, placeholder = "") => (
    <div>
      <label className={labelCls}>{label}</label>
      <input className={inputCls} value={biz[key]} placeholder={placeholder}
        onChange={(e) => setBiz({ ...biz, [key]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Datos del negocio, redes y ubicación</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {bizField("WhatsApp del negocio (10 dígitos)", "whatsapp", "55 1234 5678")}
          {bizField("Dirección", "direccion")}
          {bizField("Enlace de mapa (Google Maps)", "url_mapa", "https://maps.google.com/…")}
          {bizField("Enlace de reseñas de Google", "url_resenas_google", "https://g.page/…")}
          {bizField("Instagram", "instagram", "https://www.instagram.com/fiesco_studio/")}
          {bizField("Facebook", "facebook")}
          {bizField("TikTok", "tiktok")}
        </div>
        <button
          className={`${btnCls} mt-4`}
          onClick={async () => {
            const payload = Object.fromEntries(
              Object.entries(biz).map(([k, v]) => [k, v.trim() || null]),
            );
            const ok = await run(
              async () => supabase.from("businesses").update(payload).eq("id", business.id),
              "Datos del negocio guardados.",
            );
            if (ok) props.setBusiness({ ...business, ...payload });
          }}
        >
          Guardar datos
        </button>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Dinámicas del momento</h2>
        <div className="mt-3 space-y-2">
          {props.promotions.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-100 p-3">
              <div>
                <p className="font-medium">{p.titulo} {!p.activo && <span className="text-xs text-neutral-400">(inactiva)</span>}</p>
                <p className="text-sm text-neutral-500">{p.descripcion}</p>
              </div>
              <div className="flex gap-1.5">
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("promotions")
                    .update({ activo: !p.activo }).eq("id", p.id),
                    p.activo ? "Dinámica desactivada." : "Dinámica activada.")}>
                  {p.activo ? "Desactivar" : "Activar"}
                </button>
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("promotions").delete().eq("id", p.id),
                    "Dinámica eliminada.")}>
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
        <form
          className="mt-4 grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              async () => supabase.from("promotions").insert({
                business_id: business.id, titulo: promo.titulo,
                descripcion: promo.descripcion || null, orden: props.promotions.length + 1,
              }),
              "Dinámica agregada.",
            );
            if (ok) setPromo({ titulo: "", descripcion: "" });
          }}
        >
          <div>
            <label className={labelCls}>Título</label>
            <input className={inputCls} required value={promo.titulo}
              onChange={(e) => setPromo({ ...promo, titulo: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Descripción</label>
            <input className={inputCls} value={promo.descripcion}
              onChange={(e) => setPromo({ ...promo, descripcion: e.target.value })} />
          </div>
          <button className={btnCls} type="submit">Agregar</button>
        </form>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Galería de resultados</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {props.gallery.map((g) => (
            <figure key={g.id} className="rounded-xl border border-neutral-100 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.foto_url} alt={g.categoria}
                className="aspect-square w-full rounded-lg object-cover" />
              <figcaption className="mt-2 flex items-center justify-between text-xs">
                <span className="capitalize">{g.categoria}{g.activo ? "" : " · inactiva"}</span>
                <span className="flex gap-1">
                  <button className="underline"
                    onClick={() => run(async () => supabase.from("gallery_items")
                      .update({ activo: !g.activo }).eq("id", g.id), "Galería actualizada.")}>
                    {g.activo ? "Ocultar" : "Mostrar"}
                  </button>
                  <button className="underline"
                    onClick={() => run(async () => supabase.from("gallery_items").delete().eq("id", g.id),
                      "Foto eliminada de la galería.")}>
                    Eliminar
                  </button>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 grid items-end gap-2 sm:grid-cols-[auto_1fr_auto]">
          <div>
            <label className={labelCls}>Categoría</label>
            <select className={inputCls} value={galleryCat}
              onChange={(e) => setGalleryCat(e.target.value)}>
              <option value="cortes">Cortes</option>
              <option value="barba">Barba</option>
              <option value="studio">Studio</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Subir foto</label>
            <input
              className={inputCls}
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploading(true);
                const path = `${FIESCO_SLUG}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
                const { error: upErr } = await supabase.storage
                  .from("gallery")
                  .upload(path, file, { upsert: false });
                if (upErr) {
                  await run(async () => ({ error: upErr }), "");
                  setUploading(false);
                  return;
                }
                const { data: pub } = supabase.storage.from("gallery").getPublicUrl(path);
                await run(
                  async () => supabase.from("gallery_items").insert({
                    business_id: business.id, foto_url: pub.publicUrl,
                    categoria: galleryCat, orden: props.gallery.length + 1,
                  }),
                  "Foto subida a la galería.",
                );
                setUploading(false);
                e.target.value = "";
              }}
            />
          </div>
          <p className="text-xs text-neutral-400">{uploading ? "Subiendo…" : "Se guarda en Supabase Storage."}</p>
        </div>
        <form
          className="mt-3 grid items-end gap-2 sm:grid-cols-[1fr_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              async () => supabase.from("gallery_items").insert({
                business_id: business.id, foto_url: galleryUrl,
                categoria: galleryCat, orden: props.gallery.length + 1,
              }),
              "Foto agregada por enlace.",
            );
            if (ok) setGalleryUrl("");
          }}
        >
          <div>
            <label className={labelCls}>O pega el enlace de una foto</label>
            <input className={inputCls} type="url" required value={galleryUrl}
              placeholder="https://…"
              onChange={(e) => setGalleryUrl(e.target.value)} />
          </div>
          <button className={btnCls} type="submit">Agregar foto</button>
        </form>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Productos</h2>
        <div className="mt-3 space-y-2">
          {props.products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-100 p-3">
              <div>
                <p className="font-medium">
                  {p.nombre} · {formatPrice(p.precio)}
                  {!p.disponible && <span className="text-xs text-neutral-400"> (agotado)</span>}
                </p>
                <p className="text-sm text-neutral-500">{p.descripcion}</p>
              </div>
              <div className="flex gap-1.5">
                <button className={btnGhost}
                  onClick={() => {
                    const precio = prompt("Precio $", String(p.precio));
                    if (precio === null) return;
                    run(async () => supabase.from("products")
                      .update({ precio: Number(precio) }).eq("id", p.id),
                      "Precio actualizado.");
                  }}>
                  Precio
                </button>
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("products")
                    .update({ disponible: !p.disponible }).eq("id", p.id),
                    p.disponible ? "Producto marcado agotado." : "Producto disponible.")}>
                  {p.disponible ? "Marcar agotado" : "Marcar disponible"}
                </button>
                <button className={btnGhost}
                  onClick={() => run(async () => supabase.from("products").delete().eq("id", p.id),
                    "Producto eliminado.")}>
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
        <form
          className="mt-4 grid items-end gap-2 sm:grid-cols-[1fr_1fr_110px_auto]"
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              async () => supabase.from("products").insert({
                business_id: business.id, nombre: product.nombre,
                descripcion: product.descripcion || null, precio: product.precio,
                orden: props.products.length + 1,
              }),
              "Producto agregado.",
            );
            if (ok) setProduct({ nombre: "", descripcion: "", precio: 200 });
          }}
        >
          <div>
            <label className={labelCls}>Nuevo producto</label>
            <input className={inputCls} required value={product.nombre}
              onChange={(e) => setProduct({ ...product, nombre: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Descripción</label>
            <input className={inputCls} value={product.descripcion}
              onChange={(e) => setProduct({ ...product, descripcion: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Precio $</label>
            <input className={inputCls} type="number" min={0} value={product.precio}
              onChange={(e) => setProduct({ ...product, precio: Number(e.target.value) })} />
          </div>
          <button className={btnCls} type="submit">Agregar</button>
        </form>
      </section>
    </div>
  );
}
