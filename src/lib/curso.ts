/**
 * Contenido del curso-taller. Edita aquí los textos, la fecha y el WhatsApp.
 * Después de cambiar algo: git add . → git commit → git push (Vercel redespliega).
 */
export const COURSE = {
  slug: "usaer-52-2026-12-02",

  organizer: "USAER 52",
  organizerPlace: "San Pablo Huixtepec",
  kind: "Curso-taller",

  titleTop: "Del diagnóstico",
  titleBottom: "a la práctica",
  subtitle:
    "Estrategias para la inclusión, el aprendizaje y la regulación conductual en el aula",

  /** Fecha y hora real del curso (para la cuenta regresiva), con zona horaria de México */
  datetime: "2026-12-02T11:00:00-06:00",
  dateLabel: "2 de diciembre de 2026",
  weekdayLabel: "Miércoles",
  timeLabel: "11:00 hrs.",
  registrationNote: "El registro inicia a las 10:30 hrs.",

  venueName: "Teatro Municipal de Zimatlán",
  venueMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Teatro+Municipal+de+Zimatl%C3%A1n+Oaxaca",

  /**
   * WhatsApp que recibirá las confirmaciones: solo dígitos con lada de país.
   * Ejemplo para México: "5219511234567"  (52 + 1 + lada + número).
   * Si lo dejas vacío, el registro se guarda pero no se abre WhatsApp.
   */
  whatsappNumber: "9511281180",

  /** Opciones del campo "Función" del formulario */
  roles: [
    "Docente de grupo",
    "Directivo(a) / Supervisión",
    "Psicólogo(a) / Equipo USAER",
    "Madre / padre de familia",
    "Estudiante",
    "Otro",
  ],

  speaker: {
    name: "Cecilia Inés Ramírez Quiroga",
    title: "Neuropsicóloga clínica",
    education: [
      "Licenciatura en Psicología, Universidad La Salle Oaxaca",
      "Maestría en Psicología, residencia en Neuropsicología Clínica, UNAM FES Iztacala",
      "Diplomado en Psicología Clínica, Universidad La Salle Oaxaca",
    ],
    experience: [
      "Práctica clínica privada en la ciudad de Oaxaca y en el Centro Médico Regional de la Mixteca, Huajuapan de León",
      "Docente universitaria en neurociencias, neuropsicología, evaluación neuropsicológica, psicopatología y neuropsicología forense",
      "Práctica clínica supervisada en el Hospital Psiquiátrico “Cruz del Sur”, CMN Siglo XXI, CMN “La Raza” y Hospital Psiquiátrico “Fray Bernardino Álvarez”",
    ],
    publications: [
      "Coautora en el Manual de Neurología Pediátrica para pediatras y médicos de primer contacto (Academia Mexicana de Pediatría, 2023): capítulos sobre trastorno del espectro autista y TDAH",
      "Colaboración en artículo científico sobre síndrome de Klüver-Bucy parcial en paciente pediátrico (Journal of Neuropsychology, 2023)",
    ],
  },
};

export function buildWhatsappMessage(name: string, age: number, role: string, school: string): string {
  return (
    `Confirmo, yo ${name} de ${age} años (${role}, ${school}) ` +
    `asistiré al curso-taller “${COURSE.titleTop} ${COURSE.titleBottom}” ` +
    `el ${COURSE.dateLabel}.`
  );
}
