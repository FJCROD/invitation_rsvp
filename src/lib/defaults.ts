import type {
  GalleryPhoto,
  HotelOption,
  ItineraryItem,
  WeddingSettings,
} from "./types";

/**
 * Valores seguros: se usan cuando Supabase no está configurado,
 * falla la conexión o las tablas aún no tienen registros.
 */
export const DEFAULT_SETTINGS: WeddingSettings = {
  partner_one: "Sofía",
  partner_two: "Mateo",
  monogram: "S & M",
  cover_phrase: "Nos casamos y queremos celebrarlo contigo",
  closing_message:
    "Gracias por acompañarnos en el día más especial de nuestras vidas.",

  event_datetime: "2027-01-09T16:00:00-06:00",
  timezone: "America/Mexico_City",

  song_title: "MORFINA — HUMBE",
  song_url: "/audio/morfina-humbe.mp3",

  church_name: "Parroquia de Nuestra Señora",
  church_address: "Calle Ejemplo 123, Col. Centro, Ciudad de México",
  church_time: "16:00 hrs",
  church_maps_url: "https://www.google.com/maps/search/?api=1&query=Parroquia",

  venue_name: "Jardín de Eventos",
  venue_address: "Av. Ejemplo 456, Col. Jardines, Ciudad de México",
  venue_time: "18:30 hrs",
  venue_maps_url:
    "https://www.google.com/maps/search/?api=1&query=Jardin+de+Eventos",

  dress_code_title: "Formal / Etiqueta",
  dress_code_description:
    "Te invitamos a vestir elegante para acompañarnos en esta celebración.",
  dress_code_notes:
    "Te pedimos evitar el blanco, marfil y beige, reservados para la novia.",

  liverpool_event_number: "",
  liverpool_url: "",
  amazon_title: "Mesa de regalos Amazon",
  amazon_note:
    "También puedes elegir un detalle desde nuestra lista en Amazon.",
  amazon_url: "",

  rsvp_enabled: true,
  rsvp_note: "Por favor confirma tu asistencia antes del 1 de diciembre de 2026.",
  whatsapp_number: "",
  whatsapp_message: "Hola, confirmo mi asistencia a la boda.",

  show_gallery: true,
  show_hotels: true,
  show_gifts: true,
};

export const DEFAULT_ITINERARY: ItineraryItem[] = [
  { id: "d1", time_label: "15:30", title: "Recepción de invitados", description: "Llegada y acomodo en la parroquia.", icon_name: "users", sort_order: 10, is_active: true },
  { id: "d2", time_label: "16:00", title: "Ceremonia religiosa", description: "El momento en que damos el sí frente a nuestra familia.", icon_name: "church", sort_order: 20, is_active: true },
  { id: "d3", time_label: "17:30", title: "Traslado", description: "Nos dirigimos juntos al lugar de la recepción.", icon_name: "car", sort_order: 30, is_active: true },
  { id: "d4", time_label: "18:30", title: "Cóctel de bienvenida", description: "Brindis, música y fotografías entre jardines.", icon_name: "wine", sort_order: 40, is_active: true },
  { id: "d5", time_label: "19:30", title: "Cena", description: "Una cena pensada para disfrutar en compañía.", icon_name: "utensils", sort_order: 50, is_active: true },
  { id: "d6", time_label: "21:00", title: "Primer baile", description: "Abrimos la pista con nuestra canción.", icon_name: "heart", sort_order: 60, is_active: true },
  { id: "d7", time_label: "21:30", title: "Fiesta", description: "Baile, música y celebración hasta la madrugada.", icon_name: "music", sort_order: 70, is_active: true },
];

export const DEFAULT_GALLERY: GalleryPhoto[] = [1, 2, 3, 4, 5, 6].map((n) => ({
  id: `g${n}`,
  image_url: `/gallery/foto-${n}.jpg`,
  caption: "",
  alt_text: "Los novios",
  sort_order: n * 10,
  is_active: true,
}));

export const DEFAULT_HOTELS: HotelOption[] = [
  {
    id: "h1",
    name: "Hotel Ejemplo Centro",
    distance_text: "A 10 min del lugar del evento",
    rate_or_code: "Código: BODA2027",
    phone_or_notes: "Tel. 55 0000 0000 · Menciona nuestra boda",
    booking_url: "",
    maps_url: "https://www.google.com/maps/search/?api=1&query=Hotel",
    sort_order: 10,
    is_active: true,
  },
  {
    id: "h2",
    name: "Hotel Ejemplo Jardín",
    distance_text: "A 5 min del lugar del evento",
    rate_or_code: "Tarifa preferencial",
    phone_or_notes: "Reserva directamente con el hotel",
    booking_url: "",
    maps_url: "https://www.google.com/maps/search/?api=1&query=Hotel",
    sort_order: 20,
    is_active: true,
  },
];
