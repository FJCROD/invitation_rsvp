import type { PublicData } from "./types";
import { DEFAULT_ACCENT, DEFAULT_TZ, SEED_SLUG } from "./types";

/**
 * Datos de arranque (los mismos que siembra supabase/fiesco-studio.sql).
 * Solo se usan como respaldo visual si Supabase aún no está conectado o
 * el SQL no se ha corrido; en cuanto la base responde, manda la base.
 * Precios, nombres, horarios y dirección son de ejemplo y se editan
 * desde el panel sin tocar código.
 */

const BIZ = "10000000-0000-4000-8000-000000000001";
const SVC = (n: number) => `20000000-0000-4000-8000-00000000000${n}`;
const BAR = (n: number) => `30000000-0000-4000-8000-00000000000${n}`;

function schedulesFor(
  barberId: string,
  base: number,
  days: Record<number, [string, string, string, string]>,
) {
  return Array.from({ length: 7 }, (_, dia) => {
    const d = days[dia];
    return {
      id: `40000000-0000-4000-8000-${String(base + dia).padStart(12, "0")}`,
      barber_id: barberId,
      dia_semana: dia,
      trabaja: Boolean(d),
      hora_entrada: d?.[0] ?? null,
      hora_salida: d?.[1] ?? null,
      comida_inicio: d?.[2] ?? null,
      comida_fin: d?.[3] ?? null,
    };
  });
}

export const seedPublicData: Omit<PublicData, "fromDatabase" | "configWarning"> = {
  business: {
    id: BIZ,
    nombre: "Fiesco Studio",
    slug: SEED_SLUG,
    frase: "Cortes · Barba · Experiencia. Atención enfocada en calidad y detalle, con cita en línea en menos de un minuto.",
    logo_url: null,
    color_acento: DEFAULT_ACCENT,
    whatsapp: null,
    direccion: "Cuautitlán Izcalli, Estado de México",
    latitud: null,
    longitud: null,
    url_mapa: null,
    url_resenas_google: null,
    instagram: "https://www.instagram.com/fiesco_studio/",
    facebook: null,
    tiktok: null,
    zona_horaria: DEFAULT_TZ,
    anticipacion_minima_horas: 1,
    dias_maximos_apartar: 14,
    activo: true,
    estado_servicio: "activo",
    fecha_proximo_pago: null,
    ultimo_pago_en: null,
    suspendido_desde: null,
  },
  services: [
    { id: SVC(1), business_id: BIZ, nombre: "Corte", descripcion: "Corte a tijera y máquina, lavado y peinado.", precio: 250, duracion_minutos: 45, activo: true, orden: 1 },
    { id: SVC(2), business_id: BIZ, nombre: "Corte + barba", descripcion: "Corte completo y arreglo de barba con toalla caliente.", precio: 380, duracion_minutos: 75, activo: true, orden: 2 },
    { id: SVC(3), business_id: BIZ, nombre: "Barba", descripcion: "Perfilado y arreglo de barba.", precio: 180, duracion_minutos: 30, activo: true, orden: 3 },
    { id: SVC(4), business_id: BIZ, nombre: "Botox capilar", descripcion: "Tratamiento de reconstrucción capilar.", precio: 650, duracion_minutos: 90, activo: true, orden: 4 },
    { id: SVC(5), business_id: BIZ, nombre: "Alisado", descripcion: "Alisado capilar con diagnóstico previo.", precio: 900, duracion_minutos: 120, activo: true, orden: 5 },
    { id: SVC(6), business_id: BIZ, nombre: "Diagnóstico capilar", descripcion: "Revisión del cabello y recomendación de tratamiento.", precio: 150, duracion_minutos: 30, activo: true, orden: 6 },
  ],
  barbers: [
    { id: BAR(1), business_id: BIZ, nombre: "Barbero 1", especialidad: "Cortes clásicos y fades", foto_url: null, activo: true, orden: 1 },
    { id: BAR(2), business_id: BIZ, nombre: "Barbero 2", especialidad: "Barba y diseños", foto_url: null, activo: true, orden: 2 },
    { id: BAR(3), business_id: BIZ, nombre: "Especialista capilar", especialidad: "Botox capilar y alisado", foto_url: null, activo: true, orden: 3 },
  ],
  schedules: [
    // Barbero 1: lunes a sábado 10:00-19:00, comida 14:00-15:00
    ...schedulesFor(BAR(1), 100, {
      1: ["10:00", "19:00", "14:00", "15:00"],
      2: ["10:00", "19:00", "14:00", "15:00"],
      3: ["10:00", "19:00", "14:00", "15:00"],
      4: ["10:00", "19:00", "14:00", "15:00"],
      5: ["10:00", "19:00", "14:00", "15:00"],
      6: ["10:00", "19:00", "14:00", "15:00"],
    }),
    // Barbero 2: martes a sábado 11:00-20:00, comida 15:00-16:00 (lunes descansa)
    ...schedulesFor(BAR(2), 200, {
      2: ["11:00", "20:00", "15:00", "16:00"],
      3: ["11:00", "20:00", "15:00", "16:00"],
      4: ["11:00", "20:00", "15:00", "16:00"],
      5: ["11:00", "20:00", "15:00", "16:00"],
      6: ["11:00", "20:00", "15:00", "16:00"],
    }),
    // Especialista capilar: miércoles a sábado 10:00-18:00, comida 13:00-14:00
    ...schedulesFor(BAR(3), 300, {
      3: ["10:00", "18:00", "13:00", "14:00"],
      4: ["10:00", "18:00", "13:00", "14:00"],
      5: ["10:00", "18:00", "13:00", "14:00"],
      6: ["10:00", "18:00", "13:00", "14:00"],
    }),
  ],
  hours: Array.from({ length: 7 }, (_, dia) => ({
    id: `50000000-0000-4000-8000-${String(dia).padStart(12, "0")}`,
    business_id: BIZ,
    dia_semana: dia,
    abierto: dia !== 0,
    hora_apertura: dia === 0 ? null : "10:00",
    hora_cierre: dia === 0 ? null : "20:00",
  })),
  closures: [],
  barberTimeOff: [],
  promotions: [
    {
      id: "60000000-0000-4000-8000-000000000001",
      business_id: BIZ,
      titulo: "Martes de barba",
      descripcion: "Arreglo de barba con precio especial los martes. Pregunta en el studio.",
      activo: true,
      vigencia_inicio: null,
      vigencia_fin: null,
      orden: 1,
    },
    {
      id: "60000000-0000-4000-8000-000000000002",
      business_id: BIZ,
      titulo: "Diagnóstico capilar",
      descripcion: "¿Botox o alisado? Primero revisamos tu cabello y te decimos qué te conviene.",
      activo: true,
      vigencia_inicio: null,
      vigencia_fin: null,
      orden: 2,
    },
  ],
  gallery: [
    { id: "70000000-0000-4000-8000-000000000001", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80", categoria: "cortes", activo: true, orden: 1 },
    { id: "70000000-0000-4000-8000-000000000002", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80", categoria: "studio", activo: true, orden: 2 },
    { id: "70000000-0000-4000-8000-000000000003", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80", categoria: "barba", activo: true, orden: 3 },
    { id: "70000000-0000-4000-8000-000000000004", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80", categoria: "barba", activo: true, orden: 4 },
    { id: "70000000-0000-4000-8000-000000000005", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=900&q=80", categoria: "cortes", activo: true, orden: 5 },
    { id: "70000000-0000-4000-8000-000000000006", business_id: BIZ, foto_url: "https://images.unsplash.com/photo-1567894340315-735d7c361db0?auto=format&fit=crop&w=900&q=80", categoria: "studio", activo: true, orden: 6 },
  ],
  products: [
    { id: "80000000-0000-4000-8000-000000000001", business_id: BIZ, nombre: "Cera mate", descripcion: "Fijación media, acabado natural.", precio: 220, foto_url: null, disponible: true, orden: 1 },
    { id: "80000000-0000-4000-8000-000000000002", business_id: BIZ, nombre: "Aceite para barba", descripcion: "Hidrata y da brillo sin dejar grasa.", precio: 260, foto_url: null, disponible: true, orden: 2 },
    { id: "80000000-0000-4000-8000-000000000003", business_id: BIZ, nombre: "Shampoo sin sal", descripcion: "Ideal después de botox o alisado.", precio: 240, foto_url: null, disponible: true, orden: 3 },
    { id: "80000000-0000-4000-8000-000000000004", business_id: BIZ, nombre: "Bálsamo para barba", descripcion: "Suaviza y ayuda a peinar.", precio: 230, foto_url: null, disponible: true, orden: 4 },
  ],
};
