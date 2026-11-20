import { getSupabase } from "./supabase";
import {
  DEFAULT_GALLERY,
  DEFAULT_HOTELS,
  DEFAULT_ITINERARY,
  DEFAULT_SETTINGS,
} from "./defaults";
import type { InvitationData, WeddingSettings } from "./types";

/** Combina la fila de Supabase con los defaults: solo null/undefined usan el valor por defecto. */
function mergeSettings(row: Record<string, unknown> | null): WeddingSettings {
  if (!row) return DEFAULT_SETTINGS;
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const value = row[key];
    if (value !== null && value !== undefined) merged[key] = value;
  }
  return merged as unknown as WeddingSettings;
}

async function safe<T>(fn: () => PromiseLike<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error("[invitacion] Error consultando Supabase:", err);
    return null;
  }
}

export async function getInvitationData(): Promise<InvitationData> {
  const fallback: InvitationData = {
    settings: DEFAULT_SETTINGS,
    itinerary: DEFAULT_ITINERARY,
    gallery: DEFAULT_GALLERY,
    hotels: DEFAULT_HOTELS,
    source: "fallback",
  };

  const supabase = getSupabase();
  if (!supabase) return fallback;

  const [settingsRes, itineraryRes, galleryRes, hotelsRes] = await Promise.all([
    safe(() => supabase.from("wedding_settings").select("*").limit(1).maybeSingle()),
    safe(() =>
      supabase
        .from("itinerary_items")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ),
    safe(() =>
      supabase
        .from("gallery_photos")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ),
    safe(() =>
      supabase
        .from("hotel_options")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ),
  ]);

  const settingsRow = settingsRes && !settingsRes.error ? settingsRes.data : null;
  const itinerary = itineraryRes && !itineraryRes.error ? itineraryRes.data : null;
  const gallery = galleryRes && !galleryRes.error ? galleryRes.data : null;
  const hotels = hotelsRes && !hotelsRes.error ? hotelsRes.data : null;

  if (settingsRes?.error) console.error("[invitacion] wedding_settings:", settingsRes.error.message);

  return {
    settings: mergeSettings(settingsRow as Record<string, unknown> | null),
    itinerary: itinerary && itinerary.length ? itinerary : DEFAULT_ITINERARY,
    gallery: gallery && gallery.length ? gallery : DEFAULT_GALLERY,
    hotels: hotels && hotels.length ? hotels : DEFAULT_HOTELS,
    source: settingsRow ? "supabase" : "fallback",
  };
}
