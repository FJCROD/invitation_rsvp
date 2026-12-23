# Barberías AsuFran — páginas con citas multi-barbería

Un solo sitio, una sola base de datos, una URL por barbería:

- Pública: `/<slug>` — ej. `/fiesco-studio`, `/barberia-el-rey`, `/studio-norte`
- Panel: `/<slug>/admin`

Fiesco Studio es el primer negocio (slug `fiesco-studio`) y su URL sigue
funcionando igual; es solo un slug más. Dar de alta otra barbería **no**
requiere código ni despliegue nuevo: es una fila en `businesses` más sus
servicios/barberos/horarios y su usuario del panel (ver “Dar de alta otra
barbería” abajo).

Stack: Next.js + React (igual que AsuFran), Supabase como base de datos
(PostgreSQL + Auth + Storage), despliegue en Vercel. Sin backend aparte:
la lógica delicada vive en funciones/RPC de PostgreSQL y en reglas RLS.

La página **no es boceto**: en cuanto Supabase está conectado y el SQL
corrido, marca (nombre, frase, logo, color de acento), servicios,
barberos, horarios, dinámicas, galería, productos y citas salen de la
base de datos y se administran desde el panel de cada negocio.
Los datos que siembra el SQL para Fiesco (precios, nombres “Barbero 1/2”,
horarios, productos, fotos) son de arranque: se cambian desde el panel
sin tocar código.

**Slugs reservados** (nunca usarlos para una barbería; las rutas de
AsuFran ganan y el código los rechaza): `curso`, `boda_AminePedro`,
`admin`, `api`, `login`, `panel`, `barberia`, `barberias`, `negocio`,
`negocios`, `cuenta`, `registro`, `soporte`, `ayuda`, `favicon.ico`,
`robots.txt`, `sitemap.xml`, `_next`. Formato válido: minúsculas,
números y guiones (`barberia-el-rey`). Un slug inexistente, un negocio
con `activo = false` o con `estado_servicio = 'cancelado'` responde
**404**, nunca muestra datos de otra barbería. Sin Supabase conectado,
solo `fiesco-studio` muestra el respaldo local de arranque; cualquier
otro slug es 404.

## Pasos exactos para dejarla en vivo

### 1. Supabase
1. Usa el mismo proyecto de Supabase de AsuFran o crea uno nuevo
   (las tablas ya son multi-negocio con `business_id` y todas las
   barberías comparten este proyecto; un proyecto aparte solo si quieres
   separar facturación/riesgo de otro producto).
2. En **SQL Editor**, pega y corre completo `supabase/fiesco-studio.sql`.
   Es re-ejecutable: no borra datos ni sobrescribe ediciones del panel.
   Crea tablas, RLS, RPC `get_availability`, `get_barber_time_off` y
   `create_appointment`, anti doble-reserva, bucket `gallery` y el seed
   de Fiesco Studio. **Si la base ya existía, vuelve a correrlo completo**
   para crear `barber_time_off` (vacaciones por barbero) y actualizar las
   RPC; es re-ejecutable y no borra datos.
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
`https://tu-dominio/fiesco-studio/admin` (y cada barbería nueva en su
`/<slug>` y `/<slug>/admin`, sin desplegar nada nuevo).

### 4. Cargar los datos reales (desde el panel, sin código)
Entra a `/fiesco-studio/admin` y en este orden:
1. **Página → Datos del negocio:** nombre, frase de portada, logo,
   color de acento, WhatsApp oficial (10 dígitos),
   dirección exacta, enlace de mapa, enlace de reseñas de Google,
   Instagram/Facebook/TikTok.
2. **Servicios y precios:** nombres, precios y duraciones reales.
3. **Barberos y horarios:** en cada tarjeta, **Editar** abre un solo
   formulario con todo del barbero (nombre, especialidad, foto, orden,
   activo y horarios por día con entrada, salida y comida) y un solo
   botón **Guardar barbero**. **Agregar barbero** usa el mismo formulario.
   Abajo, separados, están **Horario de la barbería** (horario general,
   anticipación mínima y días máximos) y **Cierres de toda la barbería**.
4. **Página:** dinámicas vigentes, fotos reales en la galería
   (se suben a Supabase Storage), productos y precios reales.
5. Prueba una cita completa desde la página pública y verifica que caiga
   en **Citas** del panel como “Pendiente”.

### Qué pedirle a la barbería
Servicios y precios reales · nombres y especialidad de los barberos ·
días y horario de cada barbero (entrada, salida, comida) · horario de
atención, días de cierre de todo el local y vacaciones próximas de
cada barbero · WhatsApp oficial donde
recibir citas · dirección exacta y enlace de Google Maps · enlace de
reseñas de Google · fotos de resultados y del studio · productos que
venden y precios · redes sociales.

## Vacaciones de un solo barbero

En **Barberos y horarios**, cada tarjeta tiene botón **Vacaciones**.
Ahí se agrega un rango **Desde–Hasta** con motivo (Vacaciones,
Compromiso personal, Enfermedad u Otro), se ven las próximas y pasadas,
y se puede borrar una.

- Solo afecta a ese barbero: la barbería sigue abierta y los demás
  barberos sí reciben citas, también en “sin preferencia”.
- Si el cliente elige a ese barbero, esos días salen en gris/tachados
  con etiqueta genérica **“Vacaciones”** o **“No disponible”**. El motivo
  detallado es interno del negocio y nunca llega al público (tabla
  `barber_time_off` sin lectura pública; la RPC `get_barber_time_off`
  solo devuelve barbero, rango y etiqueta).
- La RPC `create_appointment` y un trigger rechazan citas nuevas o
  movidas que caigan en vacaciones de ese barbero, aunque se manipule
  el frente o se capture a mano.
- Si ya había citas en esas fechas, **no se borran**: al guardar, el
  panel avisa cuántas hay y de quién, para moverlas o cancelarlas desde
  **Citas**.
- Es distinto de **Cierres de toda la barbería** (festivo/remodelación:
  nadie aparta). En suspensión por pago, vacaciones y horarios se ven
  en solo lectura; no se puede editar ni agregar hasta reactivar.

Para activar esto en una base ya creada: **re-corre completo
`supabase/fiesco-studio.sql`** en SQL Editor antes de desplegar el
frontend nuevo. No borra datos ni sobrescribe ediciones del panel.

## Dar de alta otra barbería (mismo sitio, misma base)

1. **Elige el slug**: corto, minúsculas y guiones, que no sea reservado
   (lista arriba). Será su URL: `https://tu-dominio/<slug>` y su panel
   `https://tu-dominio/<slug>/admin`.
2. **Inserta el negocio** en Supabase → SQL Editor (ajusta los datos):

   ```sql
   insert into public.businesses (
     nombre, slug, frase, logo_url, color_acento, whatsapp, direccion,
     instagram, zona_horaria, anticipacion_minima_horas,
     dias_maximos_apartar, activo
   ) values (
     'Barbería El Rey', 'barberia-el-rey',
     'Cortes clásicos y barba con navaja. Agenda en línea.',
     null,            -- logo_url: enlace a su logo o null (usa el nombre)
     '#8A5A2B',       -- color_acento hex; null = dorado por defecto
     null,            -- whatsapp 10 dígitos (o se carga en el panel)
     'Dirección de la barbería',
     null,            -- instagram
     'America/Mexico_City', 1, 14, true
   )
   returning id, slug;
   ```

3. **Horario del negocio** (obligatorio para que el calendario pinte
   días): 7 filas en `business_hours`, una por día (0 = domingo).
   Ejemplo lunes a sábado 10:00–20:00, domingo cerrado:

   ```sql
   insert into public.business_hours
     (business_id, dia_semana, abierto, hora_apertura, hora_cierre)
   select b.id, dia, dia <> 0,
          case when dia = 0 then null else time '10:00' end,
          case when dia = 0 then null else time '20:00' end
   from public.businesses b, generate_series(0, 6) as dia
   where b.slug = 'barberia-el-rey'
   on conflict (business_id, dia_semana) do nothing;
   ```

4. **Servicios y barberos semilla** (mínimo 1 servicio y 1 barbero con
   turno, o no habrá horarios que apartar; el resto se carga en el panel):

   ```sql
   insert into public.services (business_id, nombre, descripcion, precio, duracion_minutos, orden)
   select id, 'Corte', 'Corte a tijera y máquina.', 250, 45, 1
   from public.businesses where slug = 'barberia-el-rey';

   insert into public.barbers (business_id, nombre, especialidad, orden)
   select id, 'Barbero 1', 'Cortes clásicos', 1
   from public.businesses where slug = 'barberia-el-rey';
   ```

   Y su turno (ejemplo lunes a sábado 10:00–19:00, comida 14:00–15:00):

   ```sql
   insert into public.barber_schedules
     (business_id, barber_id, dia_semana, trabaja, hora_entrada, hora_salida, comida_inicio, comida_fin)
   select b.business_id, b.id, dia, dia between 1 and 6,
          case when dia between 1 and 6 then time '10:00' end,
          case when dia between 1 and 6 then time '19:00' end,
          case when dia between 1 and 6 then time '14:00' end,
          case when dia between 1 and 6 then time '15:00' end
   from public.barbers b
   join public.businesses neg on neg.id = b.business_id
   cross join generate_series(0, 6) as dia
   where neg.slug = 'barberia-el-rey'
   on conflict (barber_id, dia_semana) do nothing;
   ```

5. **Usuario del panel**: en **Authentication → Users** crea su usuario
   (correo y contraseña del negocio) y dale perfil **para ese negocio**:

   ```sql
   insert into public.profiles (id, business_id, rol)
   select u.id, b.id, 'admin'
   from auth.users u
   cross join public.businesses b
   where u.email = 'correo-de-la-barberia@ejemplo.com'
     and b.slug = 'barberia-el-rey'
   on conflict (id) do update
     set business_id = excluded.business_id, rol = 'admin';
   ```

   Ojo: hoy cada usuario de Auth tiene **un solo** perfil/negocio
   (`profiles.id` es llave primaria). Si tú administras varias barberías,
   usa un correo por barbería o mueve tu perfil con el SQL de arriba.
   Un usuario con perfil de otra barbería **no** entra a este panel.

6. **Entra a `/<slug>/admin`** y carga datos reales: Página → nombre,
   frase, logo, color de acento, WhatsApp, dirección, mapa, reseñas,
   redes; Servicios y precios; Barberos y horarios; dinámicas, galería
   (las fotos se suben a Storage en la carpeta `<slug>/`), productos.
   Prueba una cita desde `/<slug>` y verifica que caiga en su panel.

Para **apagar totalmente** una barbería: `update public.businesses
set activo = false where slug = 'barberia-el-rey';` — su página y panel
responden 404 y sus datos quedan guardados. Es distinto de suspender
por pago y de cancelar el servicio (ver siguiente sección).

## Suspensión por falta de pago (bloqueo sin borrar la cuenta)

Sistema **manual** (sin pasarela ni cobro automático): Francisco cambia
el estado desde Supabase → SQL Editor. Un panel maestro de AsuFran para
hacerlo con botones es fase posterior; hoy no existe superadmin en la
página a propósito, para no inventar un acceso inseguro.

Estados en `businesses.estado_servicio` (negocios existentes migran a
`'activo'` al re-correr el SQL; `activo = false` es apagado total/404 y
manda sobre el estado):

| Estado | Cliente en `/<slug>` | Negocio en `/<slug>/admin` |
|---|---|---|
| `activo` | Página normal, agenda | Panel normal |
| `gracia` | Página normal, agenda (sin aviso público) | Panel normal + banner “pago por vencer / en periodo de gracia” con `fecha_proximo_pago` |
| `suspendido` | Pantalla elegante “Página temporalmente no disponible” con marca y WhatsApp/Instagram del negocio, **sin mencionar pago/deuda**, sin servicios ni citas, `noindex` | Puede entrar, banner de suspensión y cómo reactivar (WhatsApp AsuFran 56 1821 5965), **solo lectura**: ve citas y exporta CSV; no crea/edita/cancela citas ni cambia configuración (bloqueado en UI y en RLS) |
| `cancelado` | 404 | 404 al cargar; servicio terminado |

**Nada se borra al suspender ni al cancelar**: citas, clientes,
servicios, barberos, fotos y configuración quedan intactos en la base.
Al reactivar, página y panel vuelven tal cual estaban. El negocio no
puede reactivarse solo: RLS, privilegios por columna y un trigger le
impiden cambiar `estado_servicio`, `activo`, `slug` o fechas de pago;
`motivo_suspension` es interno y nunca llega al frontend.

### SQL listo para copiar (cambia el slug y las fechas)

Consultar estado de todos los negocios:

```sql
select slug, nombre, activo, estado_servicio, fecha_proximo_pago,
       ultimo_pago_en, suspendido_desde, motivo_suspension
from public.businesses
order by nombre;
```

Marcar periodo de gracia (sigue operando, panel avisa):

```sql
update public.businesses
set estado_servicio = 'gracia',
    fecha_proximo_pago = date '2027-01-15'  -- fecha límite acordada
where slug = 'fiesco-studio';
```

Suspender por pago no reflejado (pantalla neutra + panel solo lectura):

```sql
update public.businesses
set estado_servicio = 'suspendido',
    suspendido_desde = now(),
    motivo_suspension = 'Pago no reflejado'  -- interno, no se muestra
where slug = 'fiesco-studio';
```

Reactivar tras regularizar el pago (restaura todo tal cual):

```sql
update public.businesses
set estado_servicio = 'activo',
    activo = true,
    ultimo_pago_en = now(),
    fecha_proximo_pago = date '2027-02-15',  -- siguiente fecha de pago
    suspendido_desde = null,
    motivo_suspension = null
where slug = 'fiesco-studio';
```

Cancelar definitivamente (distinto de suspender: 404 público y panel;
los datos siguen guardados para entregar su lista antes de borrar nada):

```sql
update public.businesses
set estado_servicio = 'cancelado'
where slug = 'fiesco-studio';
```

Flujo sugerido según el acuerdo: fecha de pago → `gracia` → si el pago
no se refleja tras el atraso acordado (7 días) → `suspendido` → al
regularizar → reactivar con el SQL de arriba. Cancelación definitiva
solo cuando el servicio termina de verdad, no como castigo por atraso.

### Subdominio futuro (fase posterior, no implementado)

Cuando haya dominio propio de AsuFran, cada barbería podría vivir en
`fiesco.asufranstudio.com`, `elrey.asufranstudio.com`, etc., con un
middleware de Next que lea el subdominio y lo trate como slug. La base
y el panel no cambian; solo se agrega el dominio comodín en Vercel/DNS
y la reescritura. Hoy la URL oficial es `/<slug>` en el mismo sitio.

## Cómo funciona por dentro

- **Disponibilidad:** la página pinta el calendario con la lógica de
  `src/lib/fiesco/availability.ts` (horario del negocio, turno/comida de
  cada barbero, vacaciones por barbero, cierres especiales, duración
  del servicio, anticipación y días máximos) y los rangos ocupados que
  devuelve la RPC `get_availability` (sin nombres ni teléfonos).
- **Crear cita:** solo por la RPC `create_appointment`, que valida todo
  otra vez en el servidor (teléfono mexicano de 10 dígitos, reglas de
  disponibilidad, traslapes) e inserta con estado `pendiente`.
  Además, una constraint de exclusión (`btree_gist`) impide dos citas
  activas traslapadas del mismo barbero aunque se capturen a mano, y
  triggers impiden citas sobre bloqueos, bloqueos sobre citas y citas
  en vacaciones de ese barbero.
- **Seguridad (RLS):** el público solo lee datos públicos de negocios
  que pueden agendar (`activo`/`gracia`); en suspensión solo la marca
  para la pantalla neutra, y nunca citas ni teléfonos. El panel exige
  sesión de Supabase Auth y perfil (`profiles`) de ese negocio; un
  negocio no ve datos de otro. Roles: `admin` configura todo, `staff`
  gestiona citas y bloqueos. En suspensión las escrituras del negocio
  quedan bloqueadas en RLS (solo lectura + exportación CSV), y el
  negocio no puede cambiar su estado de pago ni leer el motivo interno.
- **Recordatorios v1 (manuales):** en el panel, “Recordatorios de
  mañana” lista las citas de mañana con botón de WhatsApp (mensaje ya
  escrito) y marca de enviado con contador. Nada se envía solo.
- **Sin Supabase conectado:** solo `/fiesco-studio` muestra aviso de
  configuración pendiente y datos de arranque; cualquier otro slug es
  404. No acepta citas hasta conectar la base.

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

## Panel maestro AsuFran (/asufran-admin)

Solo para el dueño de AsuFran. Requiere correr el bloque "Panel maestro"
de `supabase/fiesco-studio.sql` y darte de alta una vez:

```sql
insert into public.platform_admins (user_id)
select id from auth.users where email = 'TU-CORREO';
```

Desde ahí: alta de negocios (slug automático, base editable opcional),
lista con citas/barberos/servicios, cambio de estado de renta
(activo/gracia/suspendido/cancelado, reactivar registra el pago) y
vinculación del correo admin. El correo del negocio debe existir antes
en Supabase Auth (Authentication > Users); el panel no crea contraseñas
ni usa la service_role en el navegador.
