import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedPublicData } from "./seed";
import type {
  Business,
  BusinessMeta,
  BusyRange,
  PublicBarberTimeOff,
  PublicData,
  ServiceStatus,
} from "./types";
import { isValidBusinessSlug, SEED_SLUG } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isBarberiaDbConfigured = Boolean(url && anonKey);
/** Alias histórico (nombres internos del módulo). */
export const isFiescoDbConfigured = isBarberiaDbConfigured;

let browserClient: SupabaseClient | null = null;

/**
 * Cliente de navegador de las barberías. A diferencia del cliente de
 * AsuFran (src/lib/supabase.ts, sin sesión), este sí persiste la sesión
 * porque el panel /<slug>/admin usa Supabase Auth. En servidor devuelve
 * un cliente sin sesión para metadata/existencia del negocio.
 */
export function getBarberiaSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (typeof window === "undefined") {
    return createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    });
  }
  if (browserClient) return browserClient;
  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storageKey: "fiesco-studio-auth",
    },
  });
  return browserClient;
}
/** Alias histórico (nombres internos del módulo). */
export const getFiescoSupabase = getBarberiaSupabase;

const CONFIG_WARNING =
  "Configuración pendiente: conecta Supabase y corre supabase/fiesco-studio.sql para que las citas se guarden en la base de datos. Mientras tanto se muestran los datos de arranque.";

function fallback(warning: string): PublicData {
  return { ...seedPublicData, fromDatabase: false, configWarning: warning };
}

/**
 * Columnas seguras de businesses para anon/authenticated. Nunca incluye
 * motivo_suspension (interno) ni fechas de pago: esas solo las ve el
 * propio negocio vía RPC get_business_service_status. El SQL además
 * revoca el SELECT de las demás columnas (privilegios por columna).
 */
export const BUSINESS_PUBLIC_COLUMNS =
  "id,nombre,slug,frase,logo_url,color_acento,whatsapp,direccion,url_mapa,url_resenas_google,instagram,facebook,tiktok,zona_horaria,anticipacion_minima_horas,dias_maximos_apartar,activo,estado_servicio,latitud,longitud" as const;

const SERVICE_STATUSES: ServiceStatus[] = ["activo", "gracia", "suspendido", "cancelado"];

export function normalizeBusiness(raw: Record<string, unknown>): Business {
  const estado = raw.estado_servicio as ServiceStatus;
  return {
    ...(raw as unknown as Business),
    frase: (raw.frase as string | null) ?? null,
    logo_url: (raw.logo_url as string | null) ?? null,
    color_acento: (raw.color_acento as string | null) ?? null,
    // Bases viejas sin la columna (SQL aún no re-corrido): activo.
    estado_servicio: SERVICE_STATUSES.includes(estado) ? estado : "activo",
    fecha_proximo_pago: (raw.fecha_proximo_pago as string | null) ?? null,
    ultimo_pago_en: (raw.ultimo_pago_en as string | null) ?? null,
    suspendido_desde: (raw.suspendido_desde as string | null) ?? null,
  };
}

function seedMeta(): BusinessMeta {
  const b = seedPublicData.business;
  return {
    id: b.id, nombre: b.nombre, slug: b.slug, frase: b.frase,
    logo_url: b.logo_url, color_acento: b.color_acento, direccion: b.direccion,
    whatsapp: b.whatsapp, instagram: b.instagram,
    estado_servicio: b.estado_servicio,
  };
}

/**
 * Marca/existencia de un negocio por slug (metadata y 404).
 * Sin Supabase solo existe el slug semilla; slug inexistente, activo=false
 * o estado_servicio=cancelado devuelve null (404). Suspendido devuelve
 * solo marca básica para la pantalla “temporalmente no disponible”.
 */
export async function loadBusinessMeta(slug: string): Promise<BusinessMeta | null> {
  if (!isValidBusinessSlug(slug)) return null;
  const supabase = getBarberiaSupabase();
  if (!supabase) return slug === SEED_SLUG ? seedMeta() : null;
  try {
    const { data, error } = await supabase
      .from("businesses")
      .select(BUSINESS_PUBLIC_COLUMNS)
      .eq("slug", slug)
      .eq("activo", true)
      .maybeSingle();
    if (error) return slug === SEED_SLUG ? seedMeta() : null;
    if (!data) return null;
    const b = normalizeBusiness(data as unknown as Record<string, unknown>);
    // Cancelado = servicio terminado: 404 público y de panel, como
    // activo=false. Suspendido sí devuelve marca para la pantalla neutra.
    if (b.estado_servicio === "cancelado") return null;
    return {
      id: b.id, nombre: b.nombre, slug: b.slug, frase: b.frase,
      logo_url: b.logo_url, color_acento: b.color_acento, direccion: b.direccion,
      whatsapp: b.whatsapp, instagram: b.instagram,
      estado_servicio: b.estado_servicio,
    };
  } catch {
    return slug === SEED_SLUG ? seedMeta() : null;
  }
}

/**
 * Carga todo lo público del negocio del slug desde Supabase.
 * Devuelve null si el slug no existe, activo=false o cancelado (404).
 * Suspendido devuelve solo marca, sin contenido ni citas.
 * El respaldo local solo aplica al slug semilla sin base conectada.
 */
export async function loadPublicData(slug: string): Promise<PublicData | null> {
  if (!isValidBusinessSlug(slug)) return null;
  const supabase = getBarberiaSupabase();
  if (!supabase) return slug === SEED_SLUG ? fallback(CONFIG_WARNING) : null;

  try {
    const { data: rawBusiness, error } = await supabase
      .from("businesses")
      .select(BUSINESS_PUBLIC_COLUMNS)
      .eq("slug", slug)
      .eq("activo", true)
      .maybeSingle();
    if (error) return slug === SEED_SLUG ? fallback(CONFIG_WARNING) : null;
    if (!rawBusiness) return null;
    const business = normalizeBusiness(rawBusiness as unknown as Record<string, unknown>);
    if (business.estado_servicio === "cancelado") return null;
    if (business.estado_servicio === "suspendido") {
      // No se lee ni se expone contenido (servicios, galería, productos):
      // solo la marca para la pantalla neutra. Nada se borró en la base.
      return {
        business, services: [], barbers: [], schedules: [], hours: [],
        closures: [], barberTimeOff: [], promotions: [], gallery: [], products: [],
        fromDatabase: true, configWarning: null,
      };
    }

    const bizId = business.id as string;
    const [services, barbers, hours, closures, promotions, gallery, products] =
      await Promise.all([
        supabase.from("services").select("*").eq("business_id", bizId).eq("activo", true).order("orden"),
        supabase.from("barbers").select("*").eq("business_id", bizId).eq("activo", true).order("orden"),
        supabase.from("business_hours").select("*").eq("business_id", bizId).order("dia_semana"),
        supabase.from("special_closures").select("*").eq("business_id", bizId).order("fecha_inicio"),
        supabase.from("promotions").select("*").eq("business_id", bizId).eq("activo", true).order("orden"),
        supabase.from("gallery_items").select("*").eq("business_id", bizId).eq("activo", true).order("orden"),
        supabase.from("products").select("*").eq("business_id", bizId).order("orden"),
      ]);

    const barberIds = (barbers.data ?? []).map((b) => b.id as string);
    const schedules = barberIds.length
      ? await supabase.from("barber_schedules").select("*").in("barber_id", barberIds)
      : { data: [] };

    // Vacaciones por barbero vía RPC: solo rango + etiqueta genérica.
    // El motivo detallado (compromiso, enfermedad…) nunca sale al público.
    const timeOff = await supabase.rpc("get_barber_time_off", {
      p_business_slug: slug,
    });

    return {
      business,
      services: services.data ?? [],
      barbers: barbers.data ?? [],
      schedules: schedules.data ?? [],
      hours: hours.data ?? [],
      closures: closures.data ?? [],
      barberTimeOff: (timeOff.data ?? []) as PublicBarberTimeOff[],
      promotions: promotions.data ?? [],
      gallery: gallery.data ?? [],
      products: products.data ?? [],
      fromDatabase: true,
      // Si la RPC aún no existe (SQL sin re-correr), la página sigue
      // funcionando sin vacaciones; docs/fiesco-studio.md indica re-correrlo.
      configWarning: null,
    };
  } catch {
    return slug === SEED_SLUG ? fallback(CONFIG_WARNING) : null;
  }
}

/** Rangos ocupados (sin datos personales) vía RPC pública. */
export async function loadBusyRanges(
  slug: string,
  fromDate: string,
  toDate: string,
): Promise<BusyRange[]> {
  const supabase = getBarberiaSupabase();
  if (!supabase || !isValidBusinessSlug(slug)) return [];
  const { data, error } = await supabase.rpc("get_availability", {
    p_business_slug: slug,
    p_from: fromDate,
    p_to: toDate,
  });
  if (error || !data) return [];
  return data as BusyRange[];
}

export type CreateAppointmentResult = {
  id: string;
  barber_id: string;
  barber_nombre: string;
  inicio: string;
  fin: string;
  estado: string;
};

/** Crea la cita por la RPC que valida todo en el servidor. */
export async function createAppointment(args: {
  slug: string;
  serviceId: string;
  barberId: string | null;
  startUtcIso: string;
  name: string;
  phone: string;
  acceptsWhatsapp: boolean;
}): Promise<CreateAppointmentResult> {
  const supabase = getBarberiaSupabase();
  if (!supabase || !isValidBusinessSlug(args.slug)) {
    throw new Error(
      "La base de datos aún no está conectada. Conecta Supabase para poder apartar citas.",
    );
  }
  const { data, error } = await supabase.rpc("create_appointment", {
    p_business_slug: args.slug,
    p_service_id: args.serviceId,
    p_barber_id: args.barberId,
    p_inicio: args.startUtcIso,
    p_cliente_nombre: args.name,
    p_cliente_telefono: args.phone,
    p_acepta_whatsapp: args.acceptsWhatsapp,
  });
  if (error) throw new Error(error.message);
  return data as CreateAppointmentResult;
}

export function waLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  const withCountry = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
}

export function formatPrice(n: number): string {
  return `$${Number(n).toLocaleString("es-MX", { maximumFractionDigits: 0 })}`;
}

export function formatDateLong(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(d);
}
