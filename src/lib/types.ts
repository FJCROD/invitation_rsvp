export interface WeddingSettings {
  partner_one: string;
  partner_two: string;
  monogram: string;
  cover_phrase: string;
  closing_message: string;

  event_datetime: string; // ISO con offset
  timezone: string;

  song_title: string;
  song_url: string;

  church_name: string;
  church_address: string;
  church_time: string;
  church_maps_url: string;

  venue_name: string;
  venue_address: string;
  venue_time: string;
  venue_maps_url: string;

  dress_code_title: string;
  dress_code_description: string;
  dress_code_notes: string;

  liverpool_event_number: string;
  liverpool_url: string;
  amazon_title: string;
  amazon_note: string;
  amazon_url: string;

  rsvp_enabled: boolean;
  rsvp_note: string;
  whatsapp_number: string;
  whatsapp_message: string;

  show_gallery: boolean;
  show_hotels: boolean;
  show_gifts: boolean;
}

export interface ItineraryItem {
  id: string;
  time_label: string;
  title: string;
  description: string;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
}

export interface GalleryPhoto {
  id: string;
  image_url: string;
  caption: string;
  alt_text: string;
  sort_order: number;
  is_active: boolean;
}

export interface HotelOption {
  id: string;
  name: string;
  distance_text: string;
  rate_or_code: string;
  phone_or_notes: string;
  booking_url: string;
  maps_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface RsvpPayload {
  guest_name: string;
  attending: boolean;
  passes_count: number;
  dietary_notes: string;
  message: string;
}

export interface InvitationData {
  settings: WeddingSettings;
  itinerary: ItineraryItem[];
  gallery: GalleryPhoto[];
  hotels: HotelOption[];
  gifts: GiftRegistry[];
  /** "supabase" si hubo respuesta válida, "fallback" si se usaron los valores por defecto */
  source: "supabase" | "fallback";
}

export interface GiftRegistry {
  id: string;
  store_name: string;
  title: string;
  event_number: string;
  note: string;
  url: string;
  icon_name?: string;   // ← agrega esta línea
  sort_order: number;
  is_active: boolean;
}
