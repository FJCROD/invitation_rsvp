/** Estado del servicio/renta. `activo=false` es apagado total (404) y
 *  manda sobre este estado; ver docs/fiesco-studio.md. */
export type ServiceStatus = "activo" | "gracia" | "suspendido" | "cancelado";

export type Business = {
  id: string;
  nombre: string;
  slug: string;
  frase: string | null;
  logo_url: string | null;
  color_acento: string | null;
  whatsapp: string | null;
  direccion: string | null;
  latitud: number | null;
  longitud: number | null;
  url_mapa: string | null;
  url_resenas_google: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  zona_horaria: string;
  anticipacion_minima_horas: number;
  dias_maximos_apartar: number;
  activo: boolean;
  estado_servicio: ServiceStatus;
  /** Solo panel del propio negocio (RPC); en vista pública va null. */
  fecha_proximo_pago: string | null;
  ultimo_pago_en: string | null;
  suspendido_desde: string | null;
  // motivo_suspension es interno de AsuFran: nunca se selecciona ni se
  // expone en el frontend.
};

export type Service = {
  id: string;
  business_id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  duracion_minutos: number;
  activo: boolean;
  orden: number;
};

export type Barber = {
  id: string;
  business_id: string;
  nombre: string;
  especialidad: string | null;
  foto_url: string | null;
  activo: boolean;
  orden: number;
};

export type BarberSchedule = {
  id: string;
  business_id?: string;
  barber_id: string;
  dia_semana: number; // 0 domingo ... 6 sábado
  trabaja: boolean;
  hora_entrada: string | null; // HH:MM[:SS]
  hora_salida: string | null;
  comida_inicio: string | null;
  comida_fin: string | null;
};

export type BusinessHour = {
  id: string;
  business_id: string;
  dia_semana: number;
  abierto: boolean;
  hora_apertura: string | null;
  hora_cierre: string | null;
};

/** Vacaciones / días no disponibles de UN barbero. El motivo detallado
 *  es interno del negocio; al público solo llega `etiqueta_publica`. */
export type BarberTimeOff = {
  id: string;
  business_id: string;
  barber_id: string;
  fecha_inicio: string; // YYYY-MM-DD
  fecha_fin: string;
  motivo: string;
  created_at?: string;
};

/** Lo único que ve el cliente: rango y etiqueta genérica, sin motivo. */
export type PublicBarberTimeOff = Pick<
  BarberTimeOff,
  "barber_id" | "fecha_inicio" | "fecha_fin"
> & {
  etiqueta_publica: "Vacaciones" | "No disponible";
};

export type SpecialClosure = {
  id: string;
  business_id: string;
  fecha_inicio: string; // YYYY-MM-DD
  fecha_fin: string;
  motivo: string;
};

export type Promotion = {
  id: string;
  business_id: string;
  titulo: string;
  descripcion: string | null;
  activo: boolean;
  vigencia_inicio: string | null;
  vigencia_fin: string | null;
  orden: number;
};

export type GalleryItem = {
  id: string;
  business_id: string;
  foto_url: string;
  categoria: string;
  activo: boolean;
  orden: number;
};

export type Product = {
  id: string;
  business_id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  foto_url: string | null;
  disponible: boolean;
  orden: number;
};

export type AppointmentStatus =
  | "pendiente"
  | "confirmada"
  | "cancelada"
  | "completada"
  | "no_llego";

export type Appointment = {
  id: string;
  business_id: string;
  barber_id: string;
  service_id: string | null;
  cliente_nombre: string;
  cliente_telefono: string;
  inicio: string;
  fin: string;
  estado: AppointmentStatus;
  origen: "web" | "manual";
  acepta_whatsapp: boolean;
  recordatorio_enviado_en: string | null;
  notas: string | null;
  created_at: string;
};

export type AppointmentBlock = {
  id: string;
  business_id: string;
  barber_id: string | null;
  inicio: string;
  fin: string;
  motivo: string;
  created_at: string;
};

/** Rango ocupado sin datos personales (lo que devuelve la RPC pública). */
export type BusyRange = {
  barber_id: string | null;
  inicio: string;
  fin: string;
};

export type PublicData = {
  business: Business;
  services: Service[];
  barbers: Barber[];
  schedules: BarberSchedule[];
  hours: BusinessHour[];
  closures: SpecialClosure[];
  barberTimeOff: PublicBarberTimeOff[];
  promotions: Promotion[];
  gallery: GalleryItem[];
  products: Product[];
  /** true si los datos vienen de Supabase; false si es el respaldo local. */
  fromDatabase: boolean;
  configWarning: string | null;
};

/** Slug semilla: único negocio con respaldo local sin Supabase. */
export const SEED_SLUG = "fiesco-studio";
export const DEFAULT_TZ = "America/Mexico_City";
export const DEFAULT_ACCENT = "#C6A15B";

/** Rutas del sitio que nunca son una barbería (las estáticas ganan en Next,
 *  pero esto protege también la carga de datos y el alta de negocios). */
export const RESERVED_SLUGS = new Set([
  "admin", "api", "boda_aminepedro", "curso", "favicon.ico", "login",
  "panel", "robots.txt", "sitemap.xml", "_next", "barberia", "barberias",
  "negocio", "negocios", "cuenta", "registro", "soporte", "ayuda",
]);

export function isValidBusinessSlug(slug: string): boolean {
  return (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    slug.length <= 63 &&
    !RESERVED_SLUGS.has(slug.toLowerCase())
  );
}

/** Color de acento seguro: solo hex corto/largo; si no, dorado por defecto. */
export function accentColor(value: string | null | undefined): string {
  return value && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
    ? value.trim()
    : DEFAULT_ACCENT;
}

export type BusinessMeta = Pick<
  Business,
  | "id" | "nombre" | "slug" | "frase" | "logo_url" | "color_acento"
  | "direccion" | "whatsapp" | "instagram" | "estado_servicio"
>;

/** ¿Puede operar/agendar? Gracia opera normal; suspendido es solo lectura. */
export function isServiceOperable(status: ServiceStatus): boolean {
  return status === "activo" || status === "gracia";
}
