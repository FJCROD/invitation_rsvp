# Invitación de boda digital · 09 · 01 · 2027

Next.js 15 · Tailwind CSS · Framer Motion · Supabase. Todo el contenido se edita desde Supabase; sin configuración la página muestra valores por defecto y nunca se rompe.

## 1. Supabase
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. **SQL Editor → New query**, pega `supabase/schema.sql` y ejecuta. Crea las 5 tablas, RLS, un bucket público `wedding-media` y datos de ejemplo (se puede re-ejecutar sin duplicar).
3. **Project Settings → API**: copia la *Project URL* y la *anon public key*.

## 2. Local
```bash
cp .env.example .env.local     # pega URL y anon key
npm install
npm run dev
```

## 3. Vercel
Sube el repo a GitHub → *Import Project* en Vercel → agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Deploy.
Los cambios en Supabase se reflejan en ≤ 60 s (ISR).

## 4. Qué editar (Table Editor)
| Tabla | Qué controla |
|---|---|
| `wedding_settings` (fila `id = 1`) | Nombres, monograma, fecha/hora (`event_datetime`, con offset `-06:00`), canción, parroquia, recepción, dress code, Liverpool/Amazon, WhatsApp, y los interruptores `show_gallery`, `show_hotels`, `show_gifts`, `rsvp_enabled` |
| `itinerary_items` | Línea de tiempo (orden por `sort_order`). `icon_name`: church, car, camera, wine, glass, utensils, cake, music, heart, sparkles, users, sun, moon |
| `gallery_photos` | Fotos: URL de Storage o ruta local (`/gallery/foto-1.jpg`) |
| `hotel_options` | Hoteles con tarifa/código y enlaces |
| `rsvp_confirmations` | Respuestas de invitados (solo tú las ves en el dashboard) |

## 5. Archivos que debes agregar
- **Audio:** coloca tu archivo en `public/audio/morfina-humbe.mp3`, o súbelo al bucket `wedding-media` y pega su URL pública en `wedding_settings.song_url`. Si el archivo no existe, el reproductor se oculta solo.
- **Fotos:** en `public/gallery/` o en Storage. Mientras una foto no cargue se muestra un marco elegante.

- **Flores decorativas:** copia tus 4 imágenes a `public/decor/` con estos nombres exactos (Vercel distingue mayúsculas): `ImagenDecoracion1.jpeg`, `ImagenDecoracion2.jpeg`, `ImagenDecoracion3.jpeg`, `ImagenDecoracion4.jpeg`. Se usan en el hero (1 y 4), dress code (2) y cierre (3). Si falta alguna, simplemente no se muestra.

## 6. Datos de ejemplo que debes reemplazar
Nombres (Sofía & Mateo), hora (16:00), parroquia, recepción, hoteles y textos son **marcadores de posición**. También faltan `liverpool_event_number`, `liverpool_url`, `amazon_url` y `whatsapp_number` (solo dígitos con lada, ej. `5215512345678`); las tarjetas de regalos se ocultan hasta que los llenes.

## Seguridad
- La *anon key* es pública por diseño; la protección está en RLS: lectura pública solo del contenido activo, y en `rsvp_confirmations` el público **solo puede insertar** (con validación de longitudes) y no leer.
- El formulario incluye un campo trampa (honeypot) contra bots.
