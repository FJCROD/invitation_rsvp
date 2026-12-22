"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import {
  AlertTriangle, ArrowLeft, Ban, BellRing, CalendarDays, CheckCircle2,
  Clock3, CreditCard, Download, Eye, EyeOff, LayoutDashboard, Loader2,
  Lock, LogOut, Mail, MessageCircle, Scissors, ShieldCheck, Store, Users,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { addDays, dateInTz, zonedToUtc } from "@/lib/fiesco/availability";
import {
  BUSINESS_PUBLIC_COLUMNS,
  formatDateLong,
  formatPrice,
  getBarberiaSupabase,
  isBarberiaDbConfigured,
  normalizeBusiness,
  waLink,
} from "@/lib/fiesco/data";
import type {
  Appointment,
  BusinessMeta,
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
import { accentColor, isServiceOperable } from "@/lib/fiesco/types";

const ACCENT = "var(--admin-accent)";
const focusCls =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--admin-accent)] focus-visible:ring-offset-2";
const inputCls =
  "min-h-12 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-neutral-900 shadow-sm outline-none transition placeholder:text-neutral-400 hover:border-neutral-400 focus:border-neutral-950 focus:ring-2 focus:ring-[color:var(--admin-accent)] disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500 sm:text-sm";
const labelCls = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-neutral-600";
const btnCls =
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${focusCls}`;
const btnGhost =
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-950 hover:bg-neutral-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${focusCls}`;
const btnWhatsApp =
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1faa55] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#178a45] active:scale-[0.98] ${focusCls}`;
const sectionCls =
  "rounded-3xl border border-neutral-200/90 bg-white p-5 shadow-[0_10px_35px_rgba(0,0,0,0.05)] sm:p-6";
const innerCardCls =
  "rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white";
const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const STATUS_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  completada: "Completada",
  no_llego: "No llegó",
};
const STATUS_STYLE: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-900 ring-amber-200",
  confirmada: "bg-emerald-100 text-emerald-900 ring-emerald-200",
  cancelada: "bg-red-100 text-red-800 ring-red-200",
  completada: "bg-neutral-900 text-white ring-neutral-900",
  no_llego: "bg-orange-100 text-orange-900 ring-orange-200",
};
const STATUS_BAR: Record<string, string> = {
  pendiente: "#d97706",
  confirmada: "#059669",
  cancelada: "#dc2626",
  completada: "#171717",
  no_llego: "#ea580c",
};

function BrandMark({
  nombre, logoUrl, frase, dark = false, large = false,
}: {
  nombre: string; logoUrl?: string | null; frase?: string | null;
  dark?: boolean; large?: boolean;
}) {
  return (
    <div className="min-w-0">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={nombre}
          className={`${large ? "max-h-20" : "max-h-11"} w-auto max-w-[220px] object-contain ${dark ? "" : ""}`} />
      ) : (
        <p className={`truncate font-display font-semibold tracking-wide ${large ? "text-5xl" : "text-2xl sm:text-3xl"} ${dark ? "text-white" : "text-neutral-950"}`}>
          {nombre}
        </p>
      )}
      {frase && (
        <p className={`mt-1 truncate text-sm ${dark ? "text-neutral-300" : "text-neutral-500"}`}>{frase}</p>
      )}
    </div>
  );
}

function ServiceBadge({ status }: { status: Business["estado_servicio"] }) {
  const meta = {
    activo: ["Activo", "bg-emerald-100 text-emerald-900 ring-emerald-200", "bg-emerald-500"],
    gracia: ["En gracia", "bg-amber-100 text-amber-900 ring-amber-200", "bg-amber-500"],
    suspendido: ["Suspendido · solo lectura", "bg-red-100 text-red-900 ring-red-200", "bg-red-500"],
    cancelado: ["Cancelado", "bg-neutral-200 text-neutral-700 ring-neutral-300", "bg-neutral-500"],
  }[status];
  return (
    <span className={`inline-flex min-h-8 items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ring-1 ${meta[1]}`}>
      <span className={`h-2 w-2 rounded-full ${meta[2]}`} aria-hidden="true" />
      {meta[0]}
    </span>
  );
}

function AsuFranCredit({ dark = false }: { dark?: boolean }) {
  return (
    <footer className={`mt-10 border-t pt-5 text-center text-xs ${dark ? "border-white/15 text-neutral-400" : "border-neutral-200 text-neutral-500"}`}>
      Desarrollado por{" "}
      <a href="/" className={`font-semibold underline-offset-4 hover:underline ${dark ? "text-neutral-200" : "text-neutral-800"} ${focusCls}`}>
        AsuFran Studio AI
      </a>
    </footer>
  );
}

function Spinner({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {label}
    </span>
  );
}

type Tab = "citas" | "recordatorios" | "servicios" | "barberos" | "pagina";

/** WhatsApp de AsuFran para reactivar el servicio tras regularizar. */
const ASUFRAN_WHATSAPP = "5618215965";

export default function FiescoAdmin({
  slug,
  initialBusiness,
}: {
  slug: string;
  initialBusiness: BusinessMeta;
}) {
  const supabase = getBarberiaSupabase();
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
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
    // El panel opera sobre el negocio de la URL (/<slug>/admin): primero se
    // resuelve ese negocio y luego se exige perfil en ESE negocio.
    const { data: biz } = await supabase
      .from("businesses")
      .select(BUSINESS_PUBLIC_COLUMNS)
      .eq("slug", slug)
      .maybeSingle();
    if (!biz) {
      setBusiness(null);
      setProfileError("Esta barbería no existe o está inactiva. Revisa el enlace del panel.");
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("business_id, rol")
      .eq("id", session.user.id)
      .maybeSingle();
    if (!profile) {
      setBusiness(null);
      setProfileError(
        "Tu usuario aún no tiene perfil de negocio. Pide que te agreguen en la tabla profiles (ver docs/fiesco-studio.md).",
      );
      return;
    }
    if (profile.business_id !== biz.id) {
      setBusiness(null);
      setProfileError(
        `Tu usuario no tiene acceso a ${biz.nombre}. Entra por el panel de tu barbería o pide que te agreguen en profiles para este negocio.`,
      );
      return;
    }
    setProfileError(null);
    const bizId = biz.id as string;
    const normalized = normalizeBusiness(biz as unknown as Record<string, unknown>);
    // Fechas de pago solo para el propio negocio, vía RPC (nunca públicas
    // ni de otro negocio; motivo_suspension no sale de la base).
    const { data: statusRows } = await supabase.rpc("get_business_service_status", {
      p_business_slug: slug,
    });
    const status = Array.isArray(statusRows) ? statusRows[0] : statusRows;
    setBusiness({
      ...normalized,
      estado_servicio: status?.estado_servicio ?? normalized.estado_servicio,
      fecha_proximo_pago: status?.fecha_proximo_pago ?? null,
      ultimo_pago_en: status?.ultimo_pago_en ?? null,
      suspendido_desde: status?.suspendido_desde ?? null,
    });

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
  }, [supabase, session, slug]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function run(action: () => Promise<{ error: { message: string } | null }>, ok: string) {
    if (business && !isServiceOperable(business.estado_servicio)) {
      setError("El servicio está suspendido: el panel está en modo solo lectura.");
      return false;
    }
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const { error: err } = await action();
      if (err) {
        setError(err.message);
        return false;
      }
      setMessage(ok);
      await reload();
      return true;
    } finally {
      setSaving(false);
    }
  }

  /** Exporta TODAS las citas/clientes del negocio a CSV (también en
   *  suspensión/cancelación: los datos son del negocio y no se borran). */
  async function exportAppointmentsCsv() {
    if (!supabase || !business || exporting) return;
    setExporting(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("appointments").select("*").eq("business_id", business.id).order("inicio");
    if (err) { setError(err.message); setExporting(false); return; }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["cliente", "telefono", "servicio", "barbero", "inicio", "fin", "estado", "origen", "notas"],
      ...((data ?? []) as Appointment[]).map((a) => [
        a.cliente_nombre, a.cliente_telefono,
        services.find((s) => s.id === a.service_id)?.nombre ?? "",
        barbers.find((b) => b.id === a.barber_id)?.nombre ?? "",
        a.inicio, a.fin, a.estado, a.origen, a.notas ?? "",
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `citas-${business.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Lista de citas y clientes descargada en CSV.");
    setExporting(false);
  }

  if (!isBarberiaDbConfigured || !supabase) {
    return (
      <Shell accent={initialBusiness.color_acento}>
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-amber-300 bg-amber-50 p-6 text-amber-950 shadow-sm sm:p-8" role="alert">
          <AlertTriangle className="h-8 w-8" aria-hidden="true" />
          <h1 className="mt-3 text-2xl font-bold">Configuración pendiente</h1>
          <p className="mt-2 text-sm leading-6">
            Conecta Supabase (variables NEXT_PUBLIC_SUPABASE_URL y
            NEXT_PUBLIC_SUPABASE_ANON_KEY), corre{" "}
            <code className="rounded bg-white/70 px-1.5 py-0.5 font-semibold">supabase/fiesco-studio.sql</code>{" "}
            y crea el usuario administrador. Los pasos exactos están en{" "}
            <code className="rounded bg-white/70 px-1.5 py-0.5 font-semibold">docs/fiesco-studio.md</code> del repo.
          </p>
          <a href={`/${slug}`} className={`${btnGhost} mt-5`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a la página
          </a>
        </div>
      </Shell>
    );
  }

  if (!authChecked) return (
    <Shell accent={initialBusiness.color_acento}>
      <div className="flex min-h-[50vh] items-center justify-center text-sm font-semibold text-neutral-600" role="status">
        <Spinner label="Cargando tu panel…" />
      </div>
    </Shell>
  );

  if (!session) {
    const accent = accentColor(initialBusiness.color_acento);
    return (
      <main
        style={{ "--admin-accent": accent } as CSSProperties}
        className="relative min-h-screen overflow-hidden bg-neutral-950 font-body text-white antialiased"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70"
          style={{ background: `radial-gradient(circle at 50% -10%, ${accent}55, transparent 34rem), radial-gradient(circle at 90% 90%, ${accent}33, transparent 26rem)` }} />
        <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <a href={`/${slug}`} className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:border-white/50 hover:bg-white/10 ${focusCls}`}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Ver página pública
            </a>
            <span className="hidden items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-neutral-400 sm:inline-flex">
              <Store className="h-4 w-4" style={{ color: accent }} aria-hidden="true" /> Soy el negocio
            </span>
          </div>

          <div className="flex flex-1 items-center justify-center py-10">
            <form
              className="w-full max-w-md rounded-[2rem] border border-white/15 bg-white/[0.97] p-6 text-neutral-950 shadow-2xl shadow-black/50 sm:p-8"
              onSubmit={async (e) => {
                e.preventDefault();
                if (signingIn) return;
                setError(null);
                setSigningIn(true);
                const { error: err } = await supabase.auth.signInWithPassword({ email, password });
                setSigningIn(false);
                if (err) setError("Correo o contraseña incorrectos. Revisa tus datos e inténtalo otra vez.");
              }}
            >
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-950 text-white shadow-sm">
                  <Scissors className="h-6 w-6" style={{ color: accent }} aria-hidden="true" />
                </div>
                <BrandMark nombre={initialBusiness.nombre} logoUrl={initialBusiness.logo_url}
                  frase={initialBusiness.frase} large />
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.28em] text-neutral-500">
                  Panel del negocio
                </p>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-neutral-500">
                  Entra para ver tus citas, recordatorios y configuración.
                </p>
              </div>

              <div className="mt-7">
                <label htmlFor="admin-email" className={labelCls}>Correo</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
                  <input id="admin-email" className={`${inputCls} pl-11`} type="email" required value={email}
                    placeholder="tu-correo@ejemplo.com"
                    onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="admin-password" className={labelCls}>Contraseña</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
                  <input id="admin-password" className={`${inputCls} pl-11 pr-12`}
                    type={showPassword ? "text" : "password"} required value={password}
                    placeholder="Tu contraseña"
                    onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={showPassword}
                    className={`absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950 ${focusCls}`}>
                    {showPassword
                      ? <EyeOff className="h-5 w-5" aria-hidden="true" />
                      : <Eye className="h-5 w-5" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-4 flex gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-800">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> {error}
                </p>
              )}
              <button className={`${btnCls} mt-6 min-h-12 w-full text-base`} type="submit" disabled={signingIn}>
                {signingIn ? <Spinner label="Entrando…" /> : "Entrar a mi panel"}
              </button>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-neutral-500">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Acceso solo para el equipo del negocio.
              </p>
            </form>
          </div>

          <AsuFranCredit dark />
        </div>
      </main>
    );
  }

  if (profileError || !business) {
    return (
      <Shell accent={initialBusiness.color_acento}>
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-amber-300 bg-amber-50 p-6 text-amber-950 shadow-sm sm:p-8" role="alert">
          <BrandMark nombre={initialBusiness.nombre} logoUrl={initialBusiness.logo_url} frase={initialBusiness.frase} />
          <p className="mt-5 flex gap-2 text-sm font-medium leading-6">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{profileError ?? "Cargando tu negocio…"}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={`/${slug}`} className={btnGhost}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a la página
            </a>
            <button className={btnCls} onClick={() => supabase.auth.signOut()}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  // Cancelado o apagado total: sin acceso operativo (la ruta además da
  // 404 al cargar). Solo mensaje, contacto y exportación de su lista.
  if (!business.activo || business.estado_servicio === "cancelado") {
    return (
      <Shell accent={business.color_acento}>
        <div className="mx-auto mt-8 max-w-2xl overflow-hidden rounded-[2rem] border border-neutral-200 bg-white shadow-xl shadow-neutral-900/5">
          <div className="bg-neutral-950 px-6 py-8 text-white sm:px-8">
            <BrandMark nombre={business.nombre} logoUrl={business.logo_url} frase={business.frase} dark large />
            <div className="mt-5"><ServiceBadge status="cancelado" /></div>
          </div>
          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-bold">Servicio terminado</h1>
            <p className="mt-3 leading-7 text-neutral-600">
              La página y el panel ya no están en servicio. Tus citas, clientes
              y configuración <strong className="text-neutral-900">no se borraron</strong>; puedes
              descargar tu lista completa o contactar a AsuFran si quieres reactivar el servicio.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button className={`${btnCls} min-h-12`} onClick={exportAppointmentsCsv} disabled={exporting}>
                {exporting ? <Spinner label="Preparando CSV…" /> : <><Download className="h-5 w-5" aria-hidden="true" /> Descargar citas y clientes</>}
              </button>
              <a className={`${btnWhatsApp} min-h-12`} target="_blank" rel="noreferrer"
                href={waLink(ASUFRAN_WHATSAPP, `Hola AsuFran, soy de ${business.nombre} y quiero información para reactivar mi página.`)}>
                <MessageCircle className="h-5 w-5" aria-hidden="true" /> Contactar a AsuFran
              </a>
            </div>
            <button className={`${btnGhost} mt-4`} onClick={() => supabase.auth.signOut()}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> Cerrar sesión
            </button>
            {message && <p role="status" className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{message}</p>}
            {error && <p role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
          </div>
        </div>
      </Shell>
    );
  }

  const readOnly = business.estado_servicio === "suspendido";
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
  const pendingReminders = tomorrowAppointments.length - sentCount;
  const nextAppointment = appointments
    .filter((a) => new Date(a.inicio).getTime() >= Date.now() &&
      (a.estado === "pendiente" || a.estado === "confirmada"))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const tabs: { key: Tab; label: string; short: string; Icon: typeof CalendarDays; badge?: number }[] = [
    { key: "citas", label: "Citas", short: "Citas", Icon: CalendarDays },
    { key: "recordatorios", label: "Recordatorios de mañana", short: "Recordar", Icon: BellRing, badge: pendingReminders },
    { key: "servicios", label: "Servicios y precios", short: "Servicios", Icon: Scissors },
    { key: "barberos", label: "Barberos y horarios", short: "Equipo", Icon: Users },
    { key: "pagina", label: "Página", short: "Página", Icon: LayoutDashboard },
  ];

  return (
    <Shell accent={business.color_acento}>
      <div className="sticky top-0 z-40 -mx-4 border-b border-neutral-200/80 bg-[#fafafa]/90 px-4 pb-3 pt-3 backdrop-blur-xl sm:-mx-2 sm:rounded-b-3xl sm:px-2">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-neutral-950 text-white shadow-sm sm:flex">
              <Scissors className="h-6 w-6" style={{ color: ACCENT }} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.28em] text-neutral-500">
                Panel del negocio
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <BrandMark nombre={business.nombre} logoUrl={business.logo_url} />
                <ServiceBadge status={business.estado_servicio} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={btnGhost} onClick={exportAppointmentsCsv} disabled={exporting}>
              {exporting ? <Spinner label="Exportando…" /> : <><Download className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Exportar citas</span><span className="sm:hidden">CSV</span></>}
            </button>
            <a className={btnGhost} href={`/${slug}`}>
              <Eye className="h-4 w-4" aria-hidden="true" /> Ver página
            </a>
            <button className={btnGhost} onClick={() => supabase.auth.signOut()} aria-label="Cerrar sesión">
              <LogOut className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </header>

        <nav aria-label="Secciones del panel" className="scrollbar-none -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {tabs.map(({ key, label, short, Icon, badge }) => {
            const active = (readOnly ? "citas" : tab) === key;
            const disabled = readOnly && key !== "citas";
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                aria-current={active ? "page" : undefined}
                aria-label={disabled ? `${label} (no disponible en modo solo lectura)` : label}
                title={disabled ? "No disponible mientras el servicio está suspendido" : label}
                onClick={() => setTab(key)}
                className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${focusCls} ${
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white shadow-md"
                    : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
                }`}
              >
                <Icon className="h-4 w-4" style={active ? { color: ACCENT } : undefined} aria-hidden="true" />
                <span className="hidden md:inline">{label}</span>
                <span className="md:hidden">{short}</span>
                {badge !== undefined && badge > 0 && (
                  <span className={`inline-flex min-h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-black ${active ? "bg-white text-neutral-950" : "bg-neutral-950 text-white"}`}
                    aria-label={`${badge} por enviar`}>
                    {badge}
                  </span>
                )}
                {disabled && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </div>

      <section aria-label="Resumen del negocio" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button type="button" onClick={() => setTab("citas")}
          className={`${sectionCls} !p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${focusCls}`}>
          <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Citas hoy <CalendarDays className="h-5 w-5" style={{ color: ACCENT }} aria-hidden="true" />
          </span>
          <span className="mt-2 block font-display text-4xl font-semibold">{todayCount}</span>
          <span className="mt-1 block text-sm text-neutral-500">para atender hoy</span>
        </button>
        <button type="button" disabled={readOnly} onClick={() => setTab("recordatorios")}
          className={`${sectionCls} !p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 ${focusCls}`}>
          <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Por recordar <BellRing className="h-5 w-5" style={{ color: ACCENT }} aria-hidden="true" />
          </span>
          <span className="mt-2 block font-display text-4xl font-semibold">{pendingReminders}</span>
          <span className="mt-1 block text-sm text-neutral-500">de {tomorrowAppointments.length} citas mañana</span>
        </button>
        <div className={`${sectionCls} !p-4`}>
          <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Próxima cita <Clock3 className="h-5 w-5" style={{ color: ACCENT }} aria-hidden="true" />
          </span>
          {nextAppointment ? (
            <>
              <span className="mt-2 block truncate text-xl font-bold">
                {localTime(nextAppointment.inicio)} · {nextAppointment.cliente_nombre}
              </span>
              <span className="mt-1 block truncate text-sm capitalize text-neutral-500">
                {formatDateLong(localDate(nextAppointment.inicio))} · {serviceName(nextAppointment.service_id)}
              </span>
            </>
          ) : (
            <>
              <span className="mt-2 block text-xl font-bold">Sin citas próximas</span>
              <span className="mt-1 block text-sm text-neutral-500">Cuando aparten, aparecerá aquí.</span>
            </>
          )}
        </div>
        <div className={`${sectionCls} !p-4`}>
          <span className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Servicio <CreditCard className="h-5 w-5" style={{ color: ACCENT }} aria-hidden="true" />
          </span>
          <span className="mt-2 block"><ServiceBadge status={business.estado_servicio} /></span>
          <span className="mt-2 block text-sm capitalize text-neutral-500">
            {business.fecha_proximo_pago
              ? `Próximo pago: ${formatDateLong(business.fecha_proximo_pago)}`
              : `${blocks.length} bloqueos próximos`}
          </span>
        </div>
      </section>

      {business.estado_servicio === "gracia" && (
        <div className="mt-5 flex gap-3 rounded-3xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950 shadow-sm" role="status">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="text-sm leading-6">
            <p className="font-bold">Tu pago está por vencer / en periodo de gracia</p>
            <p className="mt-1">
              {business.fecha_proximo_pago
                ? <>Fecha de pago registrada: <strong className="capitalize">{formatDateLong(business.fecha_proximo_pago)}</strong>. </>
                : null}
              Regulariza tu renta para evitar la suspensión de la página. Mientras
              tanto, tu página y tu panel funcionan con normalidad.
            </p>
          </div>
        </div>
      )}
      {readOnly && (
        <div className="mt-5 overflow-hidden rounded-3xl border border-red-300 bg-white shadow-lg shadow-red-900/5" role="alert">
          <div className="flex gap-3 bg-red-50 px-5 py-4 text-red-950">
            <Ban className="mt-0.5 h-7 w-7 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <p className="text-lg font-bold">Servicio suspendido por pago no reflejado</p>
              <p className="mt-1 text-sm leading-6">
                Tu página pública muestra un aviso temporal y ya no recibe citas en línea.
              </p>
            </div>
          </div>
          <div className="px-5 py-4 text-sm leading-6 text-neutral-700">
            <p>
              Este panel está en <strong className="text-neutral-950">modo solo lectura</strong>: puedes
              ver tus citas y descargar tu lista de clientes, pero no crear,
              editar ni cancelar citas ni cambiar la configuración.
            </p>
            <p className="mt-2 rounded-2xl bg-neutral-50 px-4 py-3">
              <strong className="text-neutral-950">Nada se borró.</strong> Tus citas, clientes,
              servicios, fotos y configuración quedan guardados tal cual. Al
              regularizar el pago, todo se reactiva como estaba.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <a className={`${btnWhatsApp} min-h-12 text-base`}
                target="_blank" rel="noreferrer"
                href={waLink(ASUFRAN_WHATSAPP, `Hola AsuFran, soy de ${business.nombre}. Quiero regularizar mi pago para reactivar mi página.`)}>
                <MessageCircle className="h-5 w-5" aria-hidden="true" /> Reactivar por WhatsApp
              </a>
              <button className={`${btnCls} min-h-12 text-base`} onClick={exportAppointmentsCsv} disabled={exporting}>
                {exporting ? <Spinner label="Preparando CSV…" /> : <><Download className="h-5 w-5" aria-hidden="true" /> Descargar citas y clientes</>}
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-neutral-500">AsuFran · 56 1821 5965</p>
          </div>
        </div>
      )}

      {saving && (
        <p role="status" className="mt-4 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-sm font-semibold text-white shadow-md">
          <Spinner label="Guardando cambios…" />
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 flex gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" /> {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 flex gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}

      <div className="mt-6">
        {(readOnly || tab === "citas") && (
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
            readOnly={readOnly}
          />
        )}
        {!readOnly && tab === "recordatorios" && (
          <section className={sectionCls}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-neutral-500">Mañana · manual</p>
                <h2 className="mt-1 text-2xl font-bold">Recordatorios de mañana</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-neutral-500">
                  Toca “Recordar por WhatsApp”, envía el mensaje ya escrito y marca enviado.
                  Nada se manda solo.
                </p>
              </div>
              <div className="rounded-2xl bg-neutral-950 px-4 py-3 text-center text-white">
                <p className="font-display text-3xl font-semibold">{sentCount}/{tomorrowAppointments.length}</p>
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-300">enviados</p>
              </div>
            </div>
            <div className="mt-5" aria-label={`${sentCount} de ${tomorrowAppointments.length} recordatorios enviados`}>
              <div className="flex justify-between text-sm font-semibold">
                <span>{sentCount} enviados</span>
                <span className="text-neutral-500">{pendingReminders} por enviar</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-neutral-200" role="progressbar"
                aria-valuemin={0} aria-valuemax={tomorrowAppointments.length} aria-valuenow={sentCount}>
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${tomorrowAppointments.length ? (sentCount / tomorrowAppointments.length) * 100 : 0}%` }} />
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {tomorrowAppointments.length === 0 && (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-8 text-center">
                  <BellRing className="mx-auto h-8 w-8 text-neutral-400" aria-hidden="true" />
                  <p className="mt-2 font-semibold">No hay citas para mañana</p>
                  <p className="text-sm text-neutral-500">Cuando haya citas, aquí podrás recordarlas.</p>
                </div>
              )}
              {tomorrowAppointments.map((a) => {
                const msg = `Hola ${a.cliente_nombre}, te recordamos tu cita en ${business.nombre} mañana ${formatDateLong(tomorrow)} a las ${localTime(a.inicio)} para ${serviceName(a.service_id)} con ${barberName(a.barber_id)}. ¿Nos confirmas?`;
                const sent = Boolean(a.recordatorio_enviado_en);
                return (
                  <article key={a.id} className={`rounded-3xl border p-4 sm:p-5 ${sent ? "border-emerald-200 bg-emerald-50/60" : "border-neutral-200 bg-white shadow-sm"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-neutral-950 text-white">
                          <span className="text-base font-black leading-none">{localTime(a.inicio)}</span>
                          <span className="mt-1 text-[0.6rem] font-bold uppercase tracking-wider text-neutral-300">mañana</span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-lg font-bold">{a.cliente_nombre}</p>
                          <p className="text-sm leading-6 text-neutral-600">
                            {serviceName(a.service_id)} con {barberName(a.barber_id)} · {a.cliente_telefono}
                          </p>
                          <p className="mt-1 flex flex-wrap gap-1.5">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STATUS_STYLE[a.estado]}`}>{STATUS_LABEL[a.estado]}</span>
                            {sent && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Recordatorio enviado</span>}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
                      <a className={`${btnWhatsApp} min-h-12 text-base`}
                        href={waLink(a.cliente_telefono, msg)} target="_blank" rel="noreferrer"
                        aria-label={`Recordar por WhatsApp a ${a.cliente_nombre}`}>
                        <MessageCircle className="h-5 w-5" aria-hidden="true" /> Recordar por WhatsApp
                      </a>
                      <button className={`${btnGhost} min-h-12`} disabled={saving}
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
                        }>
                        {sent ? "Desmarcar" : "Marcar enviado"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        {!readOnly && tab === "servicios" && (
          <ServicesTab business={business} services={services} run={run} supabase={supabase} />
        )}
        {!readOnly && tab === "barberos" && (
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
        {!readOnly && tab === "pagina" && (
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

function Shell({
  children, accent, credit = true,
}: {
  children: React.ReactNode; accent?: string | null; credit?: boolean;
}) {
  return (
    <main
      style={{ "--admin-accent": accentColor(accent) } as CSSProperties}
      className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(198,161,91,0.14),transparent_34rem),linear-gradient(180deg,#fafafa,#f4f4f5)] px-4 py-6 font-body text-neutral-900 antialiased sm:py-8"
    >
      <div className="mx-auto max-w-6xl">
        {children}
        {credit && <AsuFranCredit />}
      </div>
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
  readOnly?: boolean;
}) {
  const { business, appointments, blocks, barbers, services, run, supabase } = props;
  const readOnly = Boolean(props.readOnly);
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
      <section className={sectionCls}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-neutral-500">Agenda</p>
            <h2 className="mt-1 text-2xl font-bold">Próximos 7 días</h2>
          </div>
          <p className="text-sm font-medium text-neutral-500">Toca una acción para actualizar cada cita.</p>
        </div>
        <div className="mt-6 space-y-7">
        {days.map((day) => {
          const dayAppts = appointments.filter((a) => props.localDate(a.inicio) === day);
          const dayBlocks = blocks.filter((b) => props.localDate(b.inicio) === day);
          const activeCount = dayAppts.filter((a) => a.estado !== "cancelada").length;
          return (
            <div key={day}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2">
                <h3 className="text-base font-black capitalize">
                  {new Intl.DateTimeFormat("es-MX", {
                    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
                  }).format(new Date(`${day}T12:00:00Z`))}
                  {day === props.today && <span className="ml-2 rounded-full bg-neutral-950 px-2.5 py-1 align-middle text-xs font-bold text-white">Hoy</span>}
                </h3>
                <span className="text-sm font-semibold text-neutral-500">
                  {activeCount} {activeCount === 1 ? "cita" : "citas"}
                  {dayBlocks.length ? ` · ${dayBlocks.length} bloqueo${dayBlocks.length === 1 ? "" : "s"}` : ""}
                </span>
              </div>
              {dayAppts.length === 0 && dayBlocks.length === 0 && (
                <p className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-4 text-sm text-neutral-500">Sin citas este día.</p>
              )}
              <div className="mt-3 space-y-3">
                {dayAppts.map((a) => (
                  <article key={a.id}
                    className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm"
                    style={{ borderLeft: `6px solid ${STATUS_BAR[a.estado] ?? "#737373"}` }}>
                    <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                      <div className="flex min-w-0 gap-3">
                        <div className="w-[4.5rem] shrink-0 rounded-2xl bg-neutral-950 px-2 py-3 text-center text-white">
                          <p className="text-base font-black leading-none">{props.localTime(a.inicio)}</p>
                          <p className="mt-1 text-xs font-semibold text-neutral-300">a {props.localTime(a.fin)}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-lg font-bold">{a.cliente_nombre}</p>
                          <p className="text-sm leading-6 text-neutral-600">
                            {props.serviceName(a.service_id)} con {props.barberName(a.barber_id)}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${STATUS_STYLE[a.estado]}`}>{STATUS_LABEL[a.estado]}</span>
                            {a.origen === "manual" && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">Manual</span>}
                            <a className={`inline-flex min-h-8 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 ${focusCls}`}
                              href={waLink(a.cliente_telefono, `Hola ${a.cliente_nombre}, te escribimos de ${business.nombre} sobre tu cita.`)}
                              target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${a.cliente_nombre}, ${a.cliente_telefono}`}>
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> {a.cliente_telefono}
                            </a>
                          </p>
                        </div>
                      </div>
                    </div>
                    {!readOnly && (
                      <div className="grid grid-cols-2 gap-2 border-t border-neutral-100 bg-neutral-50/80 p-3 sm:flex sm:flex-wrap sm:justify-end">
                        {(["confirmada", "completada", "no_llego", "cancelada"] as const).map((st) => (
                          <button
                            key={st}
                            className={`${btnGhost} min-h-11 ${a.estado === st ? "!border-neutral-950 !bg-neutral-950 !text-white" : ""} ${st === "cancelada" && a.estado !== st ? "!border-red-200 !text-red-700 hover:!border-red-500" : ""}`}
                            disabled={a.estado === st}
                            aria-pressed={a.estado === st}
                            aria-label={`Marcar cita de ${a.cliente_nombre} como ${STATUS_LABEL[st]}`}
                            onClick={() =>
                              run(
                                async () => supabase.from("appointments").update({ estado: st }).eq("id", a.id),
                                `Cita marcada como ${STATUS_LABEL[st].toLowerCase()}.`,
                              )
                            }
                          >
                            {st === "confirmada" ? "Confirmar" : STATUS_LABEL[st]}
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
                {dayBlocks.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 p-4">
                    <p className="flex items-center gap-2 text-sm font-medium text-neutral-700">
                      <Ban className="h-5 w-5 shrink-0 text-neutral-500" aria-hidden="true" />
                      <span><strong>{props.localTime(b.inicio)}–{props.localTime(b.fin)}</strong> ·{" "}
                      {b.barber_id ? props.barberName(b.barber_id) : "Todo el negocio"} · {b.motivo}</span>
                    </p>
                    {!readOnly && (
                      <button className={btnGhost}
                        aria-label={`Quitar bloqueo de ${props.localTime(b.inicio)} a ${props.localTime(b.fin)}`}
                        onClick={() =>
                          run(async () => supabase.from("appointment_blocks").delete().eq("id", b.id),
                            "Bloqueo eliminado.")
                        }>
                        Quitar bloqueo
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        </div>
      </section>

      {readOnly && (
        <p className="flex gap-3 rounded-3xl border border-red-200 bg-red-50 p-5 text-sm leading-6 text-red-950">
          <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span><strong>Modo solo lectura.</strong> Aquí ves tus próximos 7 días.
          Usa “Descargar citas y clientes” arriba para bajar tu lista completa en CSV.</span>
        </p>
      )}
      {!readOnly && (
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <details open className={`${sectionCls} group`}>
          <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl ${focusCls}`}>
            <span>
              <span className="block text-xl font-bold">Agregar cita manual</span>
              <span className="mt-0.5 block text-sm font-normal text-neutral-500">Cliente que agendó por teléfono o WhatsApp.</span>
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xl font-light text-white transition group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
        <form
          className="mt-5"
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
          <div className="grid gap-3 sm:grid-cols-2">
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
          <button className={`${btnCls} mt-5 min-h-12 w-full sm:w-auto`} type="submit">Guardar cita manual</button>
        </form>
        </details>

        <details open className={`${sectionCls} group`}>
          <summary className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl ${focusCls}`}>
            <span>
              <span className="block text-xl font-bold">Bloquear horario</span>
              <span className="mt-0.5 block text-sm font-normal text-neutral-500">Citas fuera de plataforma, descanso, comida o día libre.</span>
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xl font-light text-white transition group-open:rotate-45" aria-hidden="true">+</span>
          </summary>
        <form
          className="mt-5"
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
          <div className="grid gap-3 sm:grid-cols-2">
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
          <button className={`${btnCls} mt-5 min-h-12 w-full sm:w-auto`} type="submit">Bloquear horario</button>
        </form>
        </details>
      </div>
      )}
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
    <section className={sectionCls}>
      <h2 className="text-2xl font-bold tracking-tight">Servicios y precios</h2>
      <p className="mt-1 text-sm leading-6 text-neutral-500">Esto es lo que ve el cliente al agendar. Guarda cada servicio después de cambiarlo.</p>
      <div className="mt-4 space-y-3">
        {services.map((s) => {
          const d = draft(s);
          return (
            <div key={s.id} className="grid items-end gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white sm:grid-cols-[1fr_110px_110px_auto]">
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
      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Barberos</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Equipo activo y turno de cada barbero. Los descansos y la comida no se ofrecen al cliente.</p>
        <div className="mt-3 space-y-2">
          {barbers.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white">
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
                    <th className="px-2 py-2">Día</th><th>Trabaja</th><th>Entrada</th>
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
                        <td className="px-2 py-2 font-semibold">{dayName}</td>
                        <td className="px-2 py-1">
                          <input type="checkbox" className="h-5 w-5 cursor-pointer accent-neutral-950"
                            checked={s.trabaja}
                            onChange={(e) => set({ trabaja: e.target.checked })} />
                        </td>
                        {(["hora_entrada", "hora_salida", "comida_inicio", "comida_fin"] as const).map((field) => (
                          <td key={field}>
                            <input type="time" className="min-h-11 rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-sm shadow-sm outline-none transition focus:border-neutral-950 focus:ring-2 focus:ring-[color:var(--admin-accent)] disabled:bg-neutral-100 disabled:text-neutral-400"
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

      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Horario de atención y reglas de apartado</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Días abiertos, anticipación mínima y cuántos días adelante se puede apartar.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-neutral-500">
                <th className="px-2 py-2">Día</th><th>Abierto</th><th>Apertura</th><th>Cierre</th>
              </tr>
            </thead>
            <tbody>
              {DAYS.map((dayName, dia) => {
                const h = hourFor(dia);
                const set = (patch: Partial<BusinessHour>) =>
                  setHourDrafts({ ...hourDrafts, [dia]: { ...h, ...patch } });
                return (
                  <tr key={dia} className="border-t border-neutral-100">
                    <td className="px-2 py-2 font-semibold">{dayName}</td>
                    <td>
                      <input type="checkbox" className="h-5 w-5 cursor-pointer accent-neutral-950"
                        checked={h.abierto}
                        onChange={(e) => set({ abierto: e.target.checked })} />
                    </td>
                    <td className="px-1 py-1">
                      <input type="time" className="min-h-11 rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-sm shadow-sm outline-none transition focus:border-neutral-950 focus:ring-2 focus:ring-[color:var(--admin-accent)] disabled:bg-neutral-100 disabled:text-neutral-400"
                        disabled={!h.abierto} value={(h.hora_apertura ?? "").slice(0, 5)}
                        onChange={(e) => set({ hora_apertura: e.target.value || null })} />
                    </td>
                    <td className="px-1 py-1">
                      <input type="time" className="min-h-11 rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-sm shadow-sm outline-none transition focus:border-neutral-950 focus:ring-2 focus:ring-[color:var(--admin-accent)] disabled:bg-neutral-100 disabled:text-neutral-400"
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

      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Cierres especiales</h2>
        <p className="text-sm text-neutral-500">Vacaciones, festivos o remodelación: esos días no se pueden apartar.</p>
        <div className="mt-3 space-y-2">
          {props.closures.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white">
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
    nombre: business.nombre ?? "",
    frase: business.frase ?? "",
    logo_url: business.logo_url ?? "",
    color_acento: business.color_acento ?? "",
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
      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Datos del negocio, redes y ubicación</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Marca, contacto y enlaces que se muestran en tu página pública.</p>
        <p className="mt-1 text-sm text-neutral-500">
          Página pública: <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-semibold text-neutral-800">/{business.slug}</code>
          {" "}· Panel: <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-semibold text-neutral-800">/{business.slug}/admin</code>
        </p>
        <div className="relative mt-5 overflow-hidden rounded-3xl bg-neutral-950 px-6 py-7 text-white shadow-lg"
          aria-label="Vista previa de la marca">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80"
            style={{ background: `radial-gradient(circle at 85% 0%, ${accentColor(biz.color_acento)}66, transparent 16rem)` }} />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <BrandMark nombre={biz.nombre || business.nombre} logoUrl={biz.logo_url || null}
              frase={biz.frase || null} dark large />
            <span className="inline-flex min-h-11 items-center rounded-full px-5 py-2.5 text-sm font-bold text-neutral-950 shadow-sm"
              style={{ backgroundColor: accentColor(biz.color_acento) }}>
              Agendar cita
            </span>
          </div>
          <p className="relative mt-4 text-xs font-bold uppercase tracking-[0.24em] text-neutral-400">
            Vista previa de tu marca
          </p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {bizField("Nombre de la barbería", "nombre")}
          {bizField("Frase de portada", "frase", "Cortes · Barba · Experiencia…")}
          {bizField("Logo (enlace de imagen, opcional)", "logo_url", "https://…/logo.png")}
          <div>
            <label className={labelCls}>Color de acento (hex)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Elegir color de acento"
                className="h-12 w-14 shrink-0 cursor-pointer rounded-xl border border-neutral-300 bg-white p-1 shadow-sm"
                value={accentColor(biz.color_acento)}
                onChange={(e) => setBiz({ ...biz, color_acento: e.target.value })}
              />
              <input
                className={inputCls}
                value={biz.color_acento}
                placeholder="#C6A15B"
                onChange={(e) => setBiz({ ...biz, color_acento: e.target.value })}
              />
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Vacío = dorado por defecto. Se usa en acentos y botones de la página.
            </p>
          </div>
          {bizField("WhatsApp del negocio (10 dígitos)", "whatsapp", "55 1234 5678")}
          {bizField("Dirección", "direccion")}
          {bizField("Enlace de mapa (Google Maps)", "url_mapa", "https://maps.google.com/…")}
          {bizField("Enlace de reseñas de Google", "url_resenas_google", "https://g.page/…")}
          {bizField("Instagram", "instagram", "https://www.instagram.com/tu-barberia/")}
          {bizField("Facebook", "facebook")}
          {bizField("TikTok", "tiktok")}
        </div>
        <button
          className={`${btnCls} mt-4`}
          onClick={async () => {
            if (!biz.nombre.trim()) {
              await run(
                async () => ({ error: { message: "El nombre de la barbería no puede quedar vacío." } }),
                "",
              );
              return;
            }
            if (
              biz.color_acento.trim() &&
              !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(biz.color_acento.trim())
            ) {
              await run(
                async () => ({
                  error: { message: "El color de acento debe ser un hex como #C6A15B." },
                }),
                "",
              );
              return;
            }
            const payload = Object.fromEntries(
              Object.entries(biz).map(([k, v]) => [
                k,
                k === "nombre" ? v.trim() : v.trim() || null,
              ]),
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

      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Dinámicas del momento</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Promociones o avisos vigentes para tus clientes.</p>
        <div className="mt-3 space-y-2">
          {props.promotions.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white">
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

      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Galería de resultados</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Fotos de cortes, barba y del studio. Oculta las que ya no quieras mostrar.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {props.gallery.map((g) => (
            <figure key={g.id} className="overflow-hidden rounded-3xl border border-neutral-200 bg-white p-2 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.foto_url} alt={g.categoria}
                className="aspect-square w-full rounded-2xl object-cover" />
              <figcaption className="mt-2 flex items-center justify-between text-xs">
                <span className="capitalize">{g.categoria}{g.activo ? "" : " · inactiva"}</span>
                <span className="flex gap-1">
                  <button className={`inline-flex min-h-11 items-center rounded-full px-2.5 font-semibold underline-offset-4 hover:underline ${focusCls}`}
                    onClick={() => run(async () => supabase.from("gallery_items")
                      .update({ activo: !g.activo }).eq("id", g.id), "Galería actualizada.")}>
                    {g.activo ? "Ocultar" : "Mostrar"}
                  </button>
                  <button className={`inline-flex min-h-11 items-center rounded-full px-2.5 font-semibold underline-offset-4 hover:underline ${focusCls}`}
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
                const path = `${business.slug}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "-")}`;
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

      <section className={sectionCls}>
        <h2 className="text-2xl font-bold tracking-tight">Productos</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">Productos para apartar por WhatsApp y marcar agotados.</p>
        <div className="mt-3 space-y-2">
          {props.products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 transition hover:border-neutral-300 hover:bg-white">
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
