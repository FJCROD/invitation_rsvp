export type Business = {
  id: string;
  nombre: string;
  slug: string;
  whatsapp: string | null;
  direccion: string | null;
  url_mapa: string | null;
  url_resenas_google: string | null;
  instagram: string | null;
  facebook: string | null;
  tiktok: string | null;
  zona_horaria: string;
  anticipacion_minima_horas: number;
  dias_maximos_apartar: number;
  activo: boolean;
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
  promotions: Promotion[];
  gallery: GalleryItem[];
  products: Product[];
  /** true si los datos vienen de Supabase; false si es el respaldo local. */
  fromDatabase: boolean;
  configWarning: string | null;
};

export const FIESCO_SLUG = "fiesco-studio";
export const FIESCO_TZ = "America/Mexico_City";
