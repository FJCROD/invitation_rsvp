import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { seedPublicData } from "./seed";
import type { BusyRange, PublicData } from "./types";
import { FIESCO_SLUG } from "./types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isFiescoDbConfigured = Boolean(url && anonKey);

let browserClient: SupabaseClient | null = null;

/**
 * Cliente de navegador para Fiesco Studio. A diferencia del cliente de
 * AsuFran (src/lib/supabase.ts, sin sesión), este sí persiste la sesión
 * porque el panel /fiesco-studio/admin usa Supabase Auth.
 */
export function getFiescoSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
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

const CONFIG_WARNING =
  "Configuración pendiente: conecta Supabase y corre supabase/fiesco-studio.sql para que las citas se guarden en la base de datos. Mientras tanto se muestran los datos de arranque.";

function fallback(warning: string): PublicData {
  return { ...seedPublicData, fromDatabase: false, configWarning: warning };
}

/** Carga todo lo público del negocio desde Supabase (con respaldo local). */
export async function loadPublicData(): Promise<PublicData> {
  const supabase = getFiescoSupabase();
  if (!supabase) return fallback(CONFIG_WARNING);

  try {
    const { data: business, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("slug", FIESCO_SLUG)
      .eq("activo", true)
      .maybeSingle();
    if (error || !business) return fallback(CONFIG_WARNING);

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

    return {
      business,
      services: services.data ?? [],
      barbers: barbers.data ?? [],
      schedules: schedules.data ?? [],
      hours: hours.data ?? [],
      closures: closures.data ?? [],
      promotions: promotions.data ?? [],
      gallery: gallery.data ?? [],
      products: products.data ?? [],
      fromDatabase: true,
      configWarning: null,
    };
  } catch {
    return fallback(CONFIG_WARNING);
  }
}

/** Rangos ocupados (sin datos personales) vía RPC pública. */
export async function loadBusyRanges(
  fromDate: string,
  toDate: string,
): Promise<BusyRange[]> {
  const supabase = getFiescoSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_availability", {
    p_business_slug: FIESCO_SLUG,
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
  serviceId: string;
  barberId: string | null;
  startUtcIso: string;
  name: string;
  phone: string;
  acceptsWhatsapp: boolean;
}): Promise<CreateAppointmentResult> {
  const supabase = getFiescoSupabase();
  if (!supabase) {
    throw new Error(
      "La base de datos aún no está conectada. Conecta Supabase para poder apartar citas.",
    );
  }
  const { data, error } = await supabase.rpc("create_appointment", {
    p_business_slug: FIESCO_SLUG,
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
