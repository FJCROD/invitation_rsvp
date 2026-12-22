import type {
  Barber,
  BarberSchedule,
  Business,
  BusinessHour,
  BusyRange,
  PublicBarberTimeOff,
  SpecialClosure,
} from "./types";

/**
 * Lógica pura de disponibilidad. La misma regla se valida en el servidor
 * dentro de la RPC `create_appointment` (supabase/fiesco-studio.sql);
 * aquí sirve para pintar el calendario sin ofrecer horarios inválidos.
 */

export type DayStatus = {
  date: string; // YYYY-MM-DD en hora del negocio
  available: boolean;
  reason: string | null; // Cerrado | No trabaja | motivo del cierre | Sin lugares
  slots: Slot[];
};

export type Slot = {
  time: string; // HH:MM hora local del negocio
  startUtc: string; // ISO
  barberIds: string[]; // barberos libres en ese horario
};

const SLOT_STEP_MIN = 30;

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Fecha YYYY-MM-DD de un instante, en la zona horaria indicada. */
export function dateInTz(instant: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 domingo ... 6 sábado, para una fecha YYYY-MM-DD. */
export function weekdayOf(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

/** Convierte fecha+hora local de una zona horaria a instante UTC. */
export function zonedToUtc(dateStr: string, timeStr: string, tz: string): Date {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const [h, mi] = timeStr.split(":").map(Number);
  // Primera aproximación como si fuera UTC; luego se corrige con el offset real.
  let utc = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date(utc));
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);
    const asUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") % 24,
      get("minute"),
      get("second"),
    );
    const offset = asUtc - utc;
    const target = Date.UTC(y, mo - 1, d, h, mi);
    const corrected = target - offset;
    if (corrected === utc) break;
    utc = corrected;
  }
  return new Date(utc);
}

export type AvailabilityInput = {
  business: Pick<
    Business,
    "zona_horaria" | "anticipacion_minima_horas" | "dias_maximos_apartar"
  >;
  durationMinutes: number;
  /** id del barbero o "any" para sin preferencia */
  barberId: string;
  barbers: Barber[];
  schedules: BarberSchedule[];
  hours: BusinessHour[];
  closures: SpecialClosure[];
  /** Vacaciones por barbero (etiqueta pública genérica, sin motivo). */
  barberTimeOff?: PublicBarberTimeOff[];
  busy: BusyRange[];
  now?: Date;
};

/** Estado de un día concreto, con sus horarios ofrecibles. */
export function dayAvailability(
  input: AvailabilityInput,
  dateStr: string,
): DayStatus {
  const tz = input.business.zona_horaria;
  const now = input.now ?? new Date();
  const today = dateInTz(now, tz);
  const weekday = weekdayOf(dateStr);

  const closure = input.closures.find(
    (c) => dateStr >= c.fecha_inicio && dateStr <= c.fecha_fin,
  );
  if (closure) {
    return { date: dateStr, available: false, reason: closure.motivo || "Cerrado", slots: [] };
  }

  const hour = input.hours.find((h) => h.dia_semana === weekday);
  if (!hour || !hour.abierto || !hour.hora_apertura || !hour.hora_cierre) {
    return { date: dateStr, available: false, reason: "Cerrado", slots: [] };
  }
  if (dateStr < today || dateStr > addDays(today, input.business.dias_maximos_apartar)) {
    return { date: dateStr, available: false, reason: "Sin lugares", slots: [] };
  }

  const openMin = timeToMinutes(hour.hora_apertura);
  const closeMin = timeToMinutes(hour.hora_cierre);

  const candidates =
    input.barberId === "any"
      ? input.barbers.filter((b) => b.activo)
      : input.barbers.filter((b) => b.id === input.barberId && b.activo);

  // Vacaciones de un solo barbero: ese barbero no recibe citas en el
  // rango, pero la barbería sigue abierta y los demás sí trabajan.
  const timeOffFor = (barberId: string) =>
    (input.barberTimeOff ?? []).find(
      (v) =>
        v.barber_id === barberId &&
        dateStr >= v.fecha_inicio &&
        dateStr <= v.fecha_fin,
    );
  if (input.barberId !== "any") {
    const off = timeOffFor(input.barberId);
    if (off) {
      return {
        date: dateStr,
        available: false,
        reason: off.etiqueta_publica,
        slots: [],
      };
    }
  }
  const availableCandidates = candidates.filter((b) => !timeOffFor(b.id));

  const working = availableCandidates
    .map((barber) => {
      const sched = input.schedules.find(
        (s) => s.barber_id === barber.id && s.dia_semana === weekday,
      );
      if (!sched || !sched.trabaja || !sched.hora_entrada || !sched.hora_salida) {
        return null;
      }
      return {
        barber,
        start: Math.max(openMin, timeToMinutes(sched.hora_entrada)),
        end: Math.min(closeMin, timeToMinutes(sched.hora_salida)),
        mealStart: sched.comida_inicio ? timeToMinutes(sched.comida_inicio) : null,
        mealEnd: sched.comida_fin ? timeToMinutes(sched.comida_fin) : null,
      };
    })
    .filter((w): w is NonNullable<typeof w> => w !== null && w.end > w.start);

  if (working.length === 0) {
    // Sin preferencia y todos los que trabajarían están de vacaciones:
    // el motivo público es genérico, nunca el detalle interno.
    const offLabels = candidates
      .map((b) => timeOffFor(b.id)?.etiqueta_publica)
      .filter(Boolean);
    const reason =
      candidates.length > 0 && offLabels.length === candidates.length
        ? offLabels.includes("Vacaciones")
          ? "Vacaciones"
          : "No disponible"
        : "No trabaja";
    return { date: dateStr, available: false, reason, slots: [] };
  }

  const earliest = now.getTime() + input.business.anticipacion_minima_horas * 3600_000;
  const busyMs = input.busy.map((b) => ({
    barberId: b.barber_id,
    start: new Date(b.inicio).getTime(),
    end: new Date(b.fin).getTime(),
  }));

  const slots: Slot[] = [];
  for (let startMin = openMin; startMin + input.durationMinutes <= closeMin; startMin += SLOT_STEP_MIN) {
    const endMin = startMin + input.durationMinutes;
    const startUtc = zonedToUtc(dateStr, minutesToTime(startMin), tz);
    const startMs = startUtc.getTime();
    const endMs = startMs + input.durationMinutes * 60_000;
    if (startMs < earliest) continue;

    const freeBarbers = working
      .filter((w) => {
        if (startMin < w.start || endMin > w.end) return false;
        if (w.mealStart !== null && w.mealEnd !== null) {
          if (startMin < w.mealEnd && endMin > w.mealStart) return false;
        }
        return !busyMs.some(
          (b) =>
            (b.barberId === null || b.barberId === w.barber.id) &&
            startMs < b.end &&
            endMs > b.start,
        );
      })
      .map((w) => w.barber.id);

    if (freeBarbers.length > 0) {
      slots.push({
        time: minutesToTime(startMin),
        startUtc: startUtc.toISOString(),
        barberIds: freeBarbers,
      });
    }
  }

  if (slots.length === 0) {
    return { date: dateStr, available: false, reason: "Sin lugares", slots: [] };
  }
  return { date: dateStr, available: true, reason: null, slots };
}

/** Ventana de días para pintar el calendario (hoy .. hoy+días máximos). */
export function calendarDays(input: AvailabilityInput): DayStatus[] {
  const tz = input.business.zona_horaria;
  const today = dateInTz(input.now ?? new Date(), tz);
  const total = Math.max(1, input.business.dias_maximos_apartar) + 1;
  return Array.from({ length: total }, (_, i) =>
    dayAvailability(input, addDays(today, i)),
  );
}
