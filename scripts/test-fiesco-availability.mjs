// Prueba rápida de reglas de disponibilidad (sin framework):
//   node --experimental-strip-types scripts/test-fiesco-availability.mjs
import assert from "node:assert";
import {
  addDays,
  dateInTz,
  dayAvailability,
  weekdayOf,
  zonedToUtc,
} from "../src/lib/fiesco/availability.ts";

const tz = "America/Mexico_City";
// Lunes 2026-12-21 09:00 hora de México.
const now = zonedToUtc("2026-12-21", "09:00", tz);
assert.equal(weekdayOf("2026-12-21"), 1, "2026-12-21 es lunes");
assert.equal(dateInTz(now, tz), "2026-12-21");

// Fixtures equivalentes al seed (sin importar seed.ts, que usa alias del bundler).
const BIZ = "biz";
const barbers = [
  { id: "b1", business_id: BIZ, nombre: "Barbero 1", activo: true, orden: 1 },
  { id: "b2", business_id: BIZ, nombre: "Barbero 2", activo: true, orden: 2 },
  { id: "esp", business_id: BIZ, nombre: "Especialista capilar", activo: true, orden: 3 },
];
function schedulesFor(barberId, days) {
  return Array.from({ length: 7 }, (_, dia) => {
    const d = days[dia];
    return {
      id: `${barberId}-${dia}`, business_id: BIZ, barber_id: barberId, dia_semana: dia,
      trabaja: Boolean(d), hora_entrada: d?.[0] ?? null, hora_salida: d?.[1] ?? null,
      comida_inicio: d?.[2] ?? null, comida_fin: d?.[3] ?? null,
    };
  });
}
const weekdays = (from, to, shift) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, shift]));
const seedPublicData = {
  business: {
    id: BIZ, zona_horaria: tz, anticipacion_minima_horas: 1, dias_maximos_apartar: 14,
  },
  barbers,
  schedules: [
    ...schedulesFor("b1", weekdays(1, 6, ["10:00", "19:00", "14:00", "15:00"])),
    ...schedulesFor("b2", weekdays(2, 6, ["11:00", "20:00", "15:00", "16:00"])),
    ...schedulesFor("esp", weekdays(3, 6, ["10:00", "18:00", "13:00", "14:00"])),
  ],
  hours: Array.from({ length: 7 }, (_, dia) => ({
    id: `h${dia}`, business_id: BIZ, dia_semana: dia, abierto: dia !== 0,
    hora_apertura: dia === 0 ? null : "10:00", hora_cierre: dia === 0 ? null : "20:00",
  })),
};

const base = {
  business: seedPublicData.business,
  durationMinutes: 45,
  barbers: seedPublicData.barbers,
  schedules: seedPublicData.schedules,
  hours: seedPublicData.hours,
  closures: [],
  busy: [],
  now,
};
const [b1, b2, esp] = seedPublicData.barbers;

// Domingo cerrado.
const sunday = dayAvailability({ ...base, barberId: "any" }, "2026-12-27");
assert.equal(sunday.available, false);
assert.equal(sunday.reason, "Cerrado");

// Especialista capilar no trabaja el lunes.
const espMonday = dayAvailability({ ...base, barberId: esp.id }, "2026-12-21");
assert.equal(espMonday.available, false);
assert.equal(espMonday.reason, "No trabaja");

// Barbero 2 entra 11:00 el martes: no hay horarios antes.
const b2Tuesday = dayAvailability({ ...base, barberId: b2.id }, "2026-12-22");
assert.ok(b2Tuesday.available);
assert.ok(b2Tuesday.slots.every((s) => s.time >= "11:00"), "sin horarios antes de las 11");
assert.ok(
  b2Tuesday.slots.every((s) => s.time < "14:30" || s.time >= "16:00"),
  "comida 15:00-16:00 respetada con servicio de 45 min",
);

// Anticipación mínima de 1 h: hoy lunes 09:00, primer horario >= 10:00.
const today = dayAvailability({ ...base, barberId: b1.id }, "2026-12-21");
assert.ok(today.slots.every((s) => s.time >= "10:00"));

// Cita ocupada 12:00-12:45 bloquea 11:30, 12:00 y 12:30 para ese barbero.
const busyStart = zonedToUtc("2026-12-22", "12:00", tz).toISOString();
const busyEnd = zonedToUtc("2026-12-22", "12:45", tz).toISOString();
const withBusy = dayAvailability(
  { ...base, barberId: b1.id, busy: [{ barber_id: b1.id, inicio: busyStart, fin: busyEnd }] },
  "2026-12-22",
);
for (const t of ["11:30", "12:00", "12:30"]) {
  assert.ok(!withBusy.slots.some((s) => s.time === t), `${t} bloqueado por cita ocupada`);
}
assert.ok(withBusy.slots.some((s) => s.time === "13:00"), "13:00 libre");

// Bloqueo de todo el negocio (barber_id null) afecta a "sin preferencia".
const blockAll = dayAvailability(
  {
    ...base,
    barberId: "any",
    busy: [{
      barber_id: null,
      inicio: zonedToUtc("2026-12-22", "10:00", tz).toISOString(),
      fin: zonedToUtc("2026-12-22", "20:00", tz).toISOString(),
    }],
  },
  "2026-12-22",
);
assert.equal(blockAll.available, false);
assert.equal(blockAll.reason, "Sin lugares");

// Cierre especial.
const closure = dayAvailability(
  {
    ...base,
    barberId: "any",
    closures: [{
      id: "x", business_id: seedPublicData.business.id,
      fecha_inicio: "2026-12-25", fecha_fin: "2026-12-26", motivo: "Vacaciones",
    }],
  },
  "2026-12-25",
);
assert.equal(closure.available, false);
assert.equal(closure.reason, "Vacaciones");

// Duración contra cierre: servicio de 120 min, último inicio 18:00 (cierra 20:00)
// y para Barbero 1 (sale 19:00) último inicio 17:00.
const long = dayAvailability(
  { ...base, barberId: b1.id, durationMinutes: 120 },
  "2026-12-22",
);
assert.equal(long.slots[long.slots.length - 1].time, "17:00");

// Más allá de días máximos (14) no se ofrece.
const far = dayAvailability({ ...base, barberId: "any" }, addDays("2026-12-21", 15));
assert.equal(far.available, false);

// Conversión zona horaria: 12:00 México = 18:00 UTC (UTC-6 sin horario de verano).
assert.equal(zonedToUtc("2026-12-22", "12:00", tz).toISOString(), "2026-12-22T18:00:00.000Z");

// Vacaciones solo de Barbero 1 (martes-miércoles): elegido = Vacaciones,
// sin preferencia sigue ofreciendo a Barbero 2 / especialista.
const barberTimeOff = [{
  barber_id: b1.id, fecha_inicio: "2026-12-22", fecha_fin: "2026-12-23",
  etiqueta_publica: "Vacaciones",
}];
const b1Vacation = dayAvailability(
  { ...base, barberId: b1.id, barberTimeOff }, "2026-12-22",
);
assert.equal(b1Vacation.available, false);
assert.equal(b1Vacation.reason, "Vacaciones");
const anyVacation = dayAvailability(
  { ...base, barberId: "any", barberTimeOff }, "2026-12-22",
);
assert.ok(anyVacation.available, "otros barberos sí trabajan");
assert.ok(
  anyVacation.slots.every((s) => !s.barberIds.includes(b1.id)),
  "Barbero 1 no aparece en sin preferencia durante sus vacaciones",
);
assert.ok(
  anyVacation.slots.some((s) => s.barberIds.includes(b2.id)),
  "Barbero 2 sigue disponible",
);
const b1Back = dayAvailability(
  { ...base, barberId: b1.id, barberTimeOff }, "2026-12-24",
);
assert.ok(b1Back.available, "al volver de vacaciones vuelve a ofrecerse");

// Motivo personal se muestra genérico, nunca el detalle interno.
const personalOff = dayAvailability(
  {
    ...base, barberId: b2.id,
    barberTimeOff: [{
      barber_id: b2.id, fecha_inicio: "2026-12-22", fecha_fin: "2026-12-22",
      etiqueta_publica: "No disponible",
    }],
  },
  "2026-12-22",
);
assert.equal(personalOff.available, false);
assert.equal(personalOff.reason, "No disponible");

console.log("✓ Disponibilidad Fiesco: todas las pruebas pasaron");
