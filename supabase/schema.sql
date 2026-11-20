-- =====================================================================
--  Invitación de boda digital · Esquema Supabase
--  Pégalo completo en: Supabase → SQL Editor → New query → Run
--  Es re-ejecutable (idempotente): no duplica datos semilla.
-- =====================================================================

-- ---------- Utilidad: updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- 1. wedding_settings  (una sola fila, id = 1)
-- =====================================================================
create table if not exists public.wedding_settings (
  id                    int primary key default 1 check (id = 1),

  -- Portada
  partner_one           text not null default 'Sofía',
  partner_two           text not null default 'Mateo',
  monogram              text not null default 'S & M',
  cover_phrase          text not null default 'Nos casamos y queremos celebrarlo contigo',
  closing_message       text not null default 'Gracias por acompañarnos en el día más especial de nuestras vidas.',

  -- Fecha del evento (cuenta regresiva)
  event_datetime        timestamptz not null default '2027-01-09T16:00:00-06:00',
  timezone              text not null default 'America/Mexico_City',

  -- Música
  song_title            text not null default 'MORFINA — HUMBE',
  song_url              text not null default '/audio/morfina-humbe.mp3',

  -- Parroquia
  church_name           text not null default 'Parroquia de Nuestra Señora',
  church_address        text not null default 'Calle Ejemplo 123, Col. Centro, Ciudad de México',
  church_time           text not null default '16:00 hrs',
  church_maps_url       text not null default 'https://www.google.com/maps/search/?api=1&query=Parroquia',

  -- Recepción
  venue_name            text not null default 'Jardín de Eventos',
  venue_address         text not null default 'Av. Ejemplo 456, Col. Jardines, Ciudad de México',
  venue_time            text not null default '18:30 hrs',
  venue_maps_url        text not null default 'https://www.google.com/maps/search/?api=1&query=Jardin+de+Eventos',

  -- Dress code
  dress_code_title        text not null default 'Formal / Etiqueta',
  dress_code_description  text not null default 'Te invitamos a vestir elegante para acompañarnos en esta celebración.',
  dress_code_notes        text not null default 'Te pedimos evitar el blanco, marfil y beige, reservados para la novia.',

  -- Mesa de regalos
  liverpool_event_number  text not null default '',
  liverpool_url           text not null default '',
  amazon_title            text not null default 'Mesa de regalos Amazon',
  amazon_note             text not null default 'También puedes elegir un detalle desde nuestra lista en Amazon.',
  amazon_url              text not null default '',

  -- RSVP
  rsvp_enabled          boolean not null default true,
  rsvp_note             text not null default 'Por favor confirma tu asistencia antes del 1 de diciembre de 2026.',
  whatsapp_number       text not null default '',   -- solo dígitos con lada país, ej. 5215512345678
  whatsapp_message      text not null default 'Hola, confirmo mi asistencia a la boda.',

  -- Interruptores de secciones opcionales
  show_gallery          boolean not null default true,
  show_hotels           boolean not null default true,
  show_gifts            boolean not null default true,

  updated_at            timestamptz not null default now()
);

drop trigger if exists trg_wedding_settings_updated on public.wedding_settings;
create trigger trg_wedding_settings_updated
  before update on public.wedding_settings
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 2. itinerary_items
-- =====================================================================
create table if not exists public.itinerary_items (
  id           uuid primary key default gen_random_uuid(),
  time_label   text not null,                 -- ej. '15:30'
  title        text not null,
  description  text not null default '',
  icon_name    text not null default 'heart', -- church, car, camera, wine, utensils, cake, music, heart, sparkles, users, sun, moon, glass
  sort_order   int  not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists itinerary_items_sort_idx on public.itinerary_items (sort_order);

-- =====================================================================
-- 3. gallery_photos
-- =====================================================================
create table if not exists public.gallery_photos (
  id          uuid primary key default gen_random_uuid(),
  image_url   text not null,                  -- URL de Storage o ruta local (/gallery/foto.jpg)
  caption     text not null default '',
  alt_text    text not null default '',
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists gallery_photos_sort_idx on public.gallery_photos (sort_order);

-- =====================================================================
-- 4. hotel_options
-- =====================================================================
create table if not exists public.hotel_options (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  distance_text   text not null default '',
  rate_or_code    text not null default '',
  phone_or_notes  text not null default '',
  booking_url     text not null default '',
  maps_url        text not null default '',
  sort_order      int  not null default 0,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now()
);
create index if not exists hotel_options_sort_idx on public.hotel_options (sort_order);

-- =====================================================================
-- 5. rsvp_confirmations
-- =====================================================================
create table if not exists public.rsvp_confirmations (
  id             uuid primary key default gen_random_uuid(),
  guest_name     text not null,
  attending      boolean not null,
  passes_count   int not null default 1 check (passes_count between 0 and 10),
  dietary_notes  text not null default '',
  message        text not null default '',
  created_at     timestamptz not null default now(),

  constraint rsvp_guest_name_len  check (char_length(btrim(guest_name)) between 2 and 120),
  constraint rsvp_dietary_len     check (char_length(dietary_notes) <= 500),
  constraint rsvp_message_len     check (char_length(message) <= 1000)
);
create index if not exists rsvp_created_idx on public.rsvp_confirmations (created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.wedding_settings   enable row level security;
alter table public.itinerary_items    enable row level security;
alter table public.gallery_photos     enable row level security;
alter table public.hotel_options      enable row level security;
alter table public.rsvp_confirmations enable row level security;

-- Lectura pública del contenido de la invitación
drop policy if exists "public read settings" on public.wedding_settings;
create policy "public read settings"
  on public.wedding_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "public read itinerary" on public.itinerary_items;
create policy "public read itinerary"
  on public.itinerary_items for select
  to anon, authenticated
  using (is_active);

drop policy if exists "public read gallery" on public.gallery_photos;
create policy "public read gallery"
  on public.gallery_photos for select
  to anon, authenticated
  using (is_active);

drop policy if exists "public read hotels" on public.hotel_options;
create policy "public read hotels"
  on public.hotel_options for select
  to anon, authenticated
  using (is_active);

-- RSVP: el público SOLO puede insertar (con validación); nadie puede leer
-- con la anon key. Tú ves las respuestas en el Table Editor del dashboard
-- (usa el rol de servicio y no depende de estas políticas).
drop policy if exists "public insert rsvp" on public.rsvp_confirmations;
create policy "public insert rsvp"
  on public.rsvp_confirmations for insert
  to anon, authenticated
  with check (
    char_length(btrim(guest_name)) between 2 and 120
    and passes_count between 0 and 10
    and char_length(dietary_notes) <= 500
    and char_length(message) <= 1000
  );

revoke all on public.rsvp_confirmations from anon, authenticated;
grant insert on public.rsvp_confirmations to anon, authenticated;

-- Solo lectura para el público en las tablas de contenido
revoke insert, update, delete on public.wedding_settings from anon, authenticated;
revoke insert, update, delete on public.itinerary_items  from anon, authenticated;
revoke insert, update, delete on public.gallery_photos   from anon, authenticated;
revoke insert, update, delete on public.hotel_options    from anon, authenticated;

-- =====================================================================
-- Storage (opcional): bucket público para fotos y audio
-- Sube tus archivos en Storage → wedding-media y pega la URL pública
-- en gallery_photos.image_url o wedding_settings.song_url.
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('wedding-media', 'wedding-media', true)
on conflict (id) do nothing;

drop policy if exists "public read wedding-media" on storage.objects;
create policy "public read wedding-media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'wedding-media');

-- =====================================================================
-- Datos semilla (edítalos desde el Table Editor)
-- =====================================================================
insert into public.wedding_settings (id) values (1)
on conflict (id) do nothing;

insert into public.itinerary_items (time_label, title, description, icon_name, sort_order)
select * from (values
  ('15:30', 'Recepción de invitados',  'Llegada y acomodo en la parroquia.',                       'users',    10),
  ('16:00', 'Ceremonia religiosa',     'El momento en que damos el sí frente a nuestra familia.',  'church',   20),
  ('17:30', 'Traslado',                'Nos dirigimos juntos al lugar de la recepción.',           'car',      30),
  ('18:30', 'Cóctel de bienvenida',    'Brindis, música y fotografías entre jardines.',            'wine',     40),
  ('19:30', 'Cena',                    'Una cena pensada para disfrutar en compañía.',             'utensils', 50),
  ('21:00', 'Primer baile',            'Abrimos la pista con nuestra canción.',                    'heart',    60),
  ('21:30', 'Fiesta',                  'Baile, música y celebración hasta la madrugada.',          'music',    70)
) as v(time_label, title, description, icon_name, sort_order)
where not exists (select 1 from public.itinerary_items);

insert into public.gallery_photos (image_url, caption, alt_text, sort_order)
select * from (values
  ('/gallery/foto-1.jpg', '', 'Los novios', 10),
  ('/gallery/foto-2.jpg', '', 'Los novios', 20),
  ('/gallery/foto-3.jpg', '', 'Los novios', 30),
  ('/gallery/foto-4.jpg', '', 'Los novios', 40),
  ('/gallery/foto-5.jpg', '', 'Los novios', 50),
  ('/gallery/foto-6.jpg', '', 'Los novios', 60)
) as v(image_url, caption, alt_text, sort_order)
where not exists (select 1 from public.gallery_photos);

insert into public.hotel_options (name, distance_text, rate_or_code, phone_or_notes, booking_url, maps_url, sort_order)
select * from (values
  ('Hotel Ejemplo Centro',  'A 10 min del lugar del evento', 'Código: BODA2027', 'Tel. 55 0000 0000 · Menciona nuestra boda', '', 'https://www.google.com/maps/search/?api=1&query=Hotel', 10),
  ('Hotel Ejemplo Jardín',  'A 5 min del lugar del evento',  'Tarifa preferencial', 'Reserva directamente con el hotel',        '', 'https://www.google.com/maps/search/?api=1&query=Hotel', 20)
) as v(name, distance_text, rate_or_code, phone_or_notes, booking_url, maps_url, sort_order)
where not exists (select 1 from public.hotel_options);
