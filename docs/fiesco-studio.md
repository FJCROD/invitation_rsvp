# Fiesco Studio — página con citas dentro del repo de AsuFran

Página pública: `/fiesco-studio` · Panel del negocio: `/fiesco-studio/admin`
Stack: Next.js + React (igual que AsuFran), Supabase como base de datos
(PostgreSQL + Auth + Storage), despliegue en Vercel. Sin backend aparte:
la lógica delicada vive en funciones/RPC de PostgreSQL y en reglas RLS.

La página **no es boceto**: en cuanto Supabase está conectado y el SQL
corrido, servicios, barberos, horarios, dinámicas, galería, productos y
citas salen de la base de datos y se administran desde el panel.
Los datos que siembra el SQL (precios, nombres “Barbero 1/2”, horarios,
productos, fotos) son de arranque: se cambian desde el panel sin tocar código.

## Pasos exactos para dejarla en vivo

### 1. Supabase
1. Usa el mismo proyecto de Supabase de AsuFran o crea uno nuevo
   (recomendado uno nuevo si vas a rentar a varios negocios: las tablas ya
   son multi-negocio con `business_id`, pero separar proyectos separa
   también la facturación y el riesgo).
2. En **SQL Editor**, pega y corre completo `supabase/fiesco-studio.sql`.
   Es re-ejecutable: no borra datos ni sobrescribe ediciones del panel.
   Crea tablas, RLS, RPC `get_availability` y `create_appointment`,
   anti doble-reserva, bucket `gallery` y el seed de Fiesco Studio.
3. En **Authentication → Users**, crea el usuario administrador
   (correo y contraseña del negocio o tuyo).
4. En **SQL Editor**, dale perfil de admin a ese usuario (cambia el correo):

   ```sql
   insert into public.profiles (id, business_id, rol)
   select u.id, b.id, 'admin'
   from auth.users u
   cross join public.businesses b
   where u.email = 'correo-del-admin@ejemplo.com'
     and b.slug = 'fiesco-studio'
   on conflict (id) do update
     set business_id = excluded.business_id, rol = 'admin';
   ```

5. En **Project Settings → API** copia la **URL** del proyecto y la clave
   **anon / publishable**. La `service_role` nunca va en el frontend ni en
   el repo.

### 2. Variables de entorno
En local (`.env.local`, ya ignorado por git) y en **Vercel → Settings →
Environment Variables**:

```
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU-CLAVE-ANON-PUBLISHABLE
```

Son las mismas variables que ya usa AsuFran; si Fiesco va en el mismo
proyecto de Supabase, no hay que agregar nada nuevo en Vercel.

### 3. Desplegar
Sube el repo a GitHub y deja que Vercel despliegue como siempre
(`npm run build`). La página queda en
`https://tu-dominio/fiesco-studio` y el panel en
`https://tu-dominio/fiesco-studio/admin`.

### 4. Cargar los datos reales (desde el panel, sin código)
Entra a `/fiesco-studio/admin` y en este orden:
1. **Página → Datos del negocio:** WhatsApp oficial (10 dígitos),
   dirección exacta, enlace de mapa, enlace de reseñas de Google,
   Instagram/Facebook/TikTok.
2. **Servicios y precios:** nombres, precios y duraciones reales.
3. **Barberos y horarios:** nombres y especialidades reales, días y turno
   de cada barbero (entrada, salida, comida), horario de atención,
   anticipación mínima y días máximos para apartar.
4. **Página:** dinámicas vigentes, fotos reales en la galería
   (se suben a Supabase Storage), productos y precios reales.
5. Prueba una cita completa desde la página pública y verifica que caiga
   en **Citas** del panel como “Pendiente”.

### Qué pedirle a la barbería
Servicios y precios reales · nombres y especialidad de los barberos ·
días y horario de cada barbero (entrada, salida, comida) · horario de
atención y días de cierre/vacaciones próximas · WhatsApp oficial donde
recibir citas · dirección exacta y enlace de Google Maps · enlace de
reseñas de Google · fotos de resultados y del studio · productos que
venden y precios · redes sociales.

## Cómo funciona por dentro

- **Disponibilidad:** la página pinta el calendario con la lógica de
  `src/lib/fiesco/availability.ts` (horario del negocio, turno/comida de
  cada barbero, cierres especiales, duración del servicio, anticipación
  y días máximos) y los rangos ocupados que devuelve la RPC
  `get_availability` (sin nombres ni teléfonos).
- **Crear cita:** solo por la RPC `create_appointment`, que valida todo
  otra vez en el servidor (teléfono mexicano de 10 dígitos, reglas de
  disponibilidad, traslapes) e inserta con estado `pendiente`.
  Además, una constraint de exclusión (`btree_gist`) impide dos citas
  activas traslapadas del mismo barbero aunque se capturen a mano, y
  triggers impiden citas sobre bloqueos y bloqueos sobre citas.
- **Seguridad (RLS):** el público solo lee datos públicos de negocios
  activos; nunca puede leer citas ni teléfonos. El panel exige sesión de
  Supabase Auth y perfil (`profiles`) de ese negocio; un negocio no ve
  datos de otro. Roles: `admin` configura todo, `staff` gestiona citas
  y bloqueos.
- **Recordatorios v1 (manuales):** en el panel, “Recordatorios de
  mañana” lista las citas de mañana con botón de WhatsApp (mensaje ya
  escrito) y marca de enviado con contador. Nada se envía solo.
- **Sin Supabase conectado:** la página muestra aviso de configuración
  pendiente y datos de arranque para revisar el diseño; no acepta citas
  hasta conectar la base. Al conectar y correr el SQL funciona sin
  tocar código.

## Fase 2 (documentada, no implementada): recordatorios automáticos

Con la **API oficial de WhatsApp Business (Cloud API) de Meta**: cuenta
Meta Business, número de negocio registrado, plantilla de utilidad
aprobada (“te recordamos tu cita…”, con botones Confirmar/Reagendar),
tarea programada que busca citas de mañana y webhook que actualiza el
estado según la respuesta. Costo de referencia en México: ~$0.1565 MXN
por mensaje de utilidad entregado (verificar tarifa vigente antes de
cotizar). Nada de librerías no oficiales con QR: Meta puede bloquear el
número. Se cobra como extra mensual sobre la renta.

## Verificación local

```bash
npm run typecheck
node --experimental-strip-types scripts/test-fiesco-availability.mjs
npm run build
```
