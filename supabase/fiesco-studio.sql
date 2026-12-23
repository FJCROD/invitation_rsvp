-- =====================================================================
-- Barberías AsuFran — página con citas multi-barbería (URL /<slug>)
-- Fiesco Studio es el primer negocio (slug fiesco-studio); cada barbería
-- nueva es una fila más en businesses, sin código nuevo.
-- Correr en Supabase → SQL Editor. Es re-ejecutable: no borra datos ni
-- sobrescribe ediciones hechas desde el panel (el seed usa ON CONFLICT
-- DO NOTHING). No toca las tablas de AsuFran (boda/curso).
--
-- Estado del servicio/renta (businesses.estado_servicio):
--   activo     -> página y panel normales.
--   gracia     -> opera normal; el panel avisa que el pago está por vencer.
--   suspendido -> página pública neutra sin citas, panel solo lectura con
--                 exportación CSV; NADA se borra, reactivar restaura todo.
--   cancelado  -> servicio terminado: página y panel 404.
-- businesses.activo=false es apagado total (404) y manda sobre el estado.
-- Negocios existentes migran con estado_servicio='activo' por defecto.
-- El control es manual desde SQL Editor (ver docs/fiesco-studio.md);
-- motivo_suspension es interno y nunca se expone al frontend.
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  slug text not null unique,
  frase text,
  logo_url text,
  color_acento text,
  whatsapp text,
  direccion text,
  url_mapa text,
  url_resenas_google text,
  instagram text,
  facebook text,
  tiktok text,
  zona_horaria text not null default 'America/Mexico_City',
  anticipacion_minima_horas numeric not null default 1,
  dias_maximos_apartar int not null default 14,
  activo boolean not null default true,
  estado_servicio text not null default 'activo'
    check (estado_servicio in ('activo', 'gracia', 'suspendido', 'cancelado')),
  fecha_proximo_pago date,
  ultimo_pago_en timestamptz,
  suspendido_desde timestamptz,
  motivo_suspension text, -- interno de AsuFran, nunca público
  created_at timestamptz not null default now()
);

-- Reconfiguración por barbería y estado de pago (bases ya creadas)
alter table public.businesses add column if not exists frase text;
alter table public.businesses add column if not exists logo_url text;
alter table public.businesses add column if not exists color_acento text;
alter table public.businesses add column if not exists estado_servicio text
  not null default 'activo';
alter table public.businesses add column if not exists fecha_proximo_pago date;
alter table public.businesses add column if not exists ultimo_pago_en timestamptz;
alter table public.businesses add column if not exists suspendido_desde timestamptz;
alter table public.businesses add column if not exists motivo_suspension text;
-- Migración segura si la columna ya existía sin default/constraint:
update public.businesses set estado_servicio = 'activo'
  where estado_servicio is null
     or estado_servicio not in ('activo', 'gracia', 'suspendido', 'cancelado');
alter table public.businesses
  alter column estado_servicio set default 'activo',
  alter column estado_servicio set not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'businesses_estado_servicio_check'
  ) then
    alter table public.businesses
      add constraint businesses_estado_servicio_check
      check (estado_servicio in ('activo', 'gracia', 'suspendido', 'cancelado'));
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  rol text not null default 'admin' check (rol in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  nombre text not null,
  descripcion text,
  precio numeric(10, 2) not null default 0,
  duracion_minutos int not null default 45 check (duracion_minutos > 0),
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  nombre text not null,
  especialidad text,
  foto_url text,
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.barber_schedules (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  barber_id uuid not null references public.barbers (id) on delete cascade,
  dia_semana int not null check (dia_semana between 0 and 6), -- 0 domingo
  trabaja boolean not null default false,
  hora_entrada time,
  hora_salida time,
  comida_inicio time,
  comida_fin time,
  unique (barber_id, dia_semana)
);

create table if not exists public.business_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  dia_semana int not null check (dia_semana between 0 and 6),
  abierto boolean not null default true,
  hora_apertura time,
  hora_cierre time,
  unique (business_id, dia_semana)
);

create table if not exists public.special_closures (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  fecha_inicio date not null,
  fecha_fin date not null,
  motivo text not null default 'Cerrado',
  created_at timestamptz not null default now(),
  check (fecha_fin >= fecha_inicio)
);

-- Vacaciones / días no disponibles de UN barbero (la barbería sigue
-- abierta y los demás barberos sí reciben citas). El motivo detallado
-- es interno: al público solo llega una etiqueta genérica por RPC.
create table if not exists public.barber_time_off (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  barber_id uuid not null references public.barbers (id) on delete cascade,
  fecha_inicio date not null,
  fecha_fin date not null,
  motivo text not null default 'Vacaciones',
  created_at timestamptz not null default now(),
  check (fecha_fin >= fecha_inicio)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  barber_id uuid not null references public.barbers (id) on delete restrict,
  service_id uuid references public.services (id) on delete set null,
  cliente_nombre text not null,
  cliente_telefono text not null,
  inicio timestamptz not null,
  fin timestamptz not null,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'confirmada', 'cancelada', 'completada', 'no_llego')),
  origen text not null default 'web' check (origen in ('web', 'manual')),
  acepta_whatsapp boolean not null default false,
  recordatorio_enviado_en timestamptz,
  notas text,
  created_at timestamptz not null default now(),
  check (fin > inicio)
);

create table if not exists public.appointment_blocks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  barber_id uuid references public.barbers (id) on delete cascade, -- null = todo el negocio
  inicio timestamptz not null,
  fin timestamptz not null,
  motivo text not null default 'Bloqueado',
  created_at timestamptz not null default now(),
  check (fin > inicio)
);

create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  titulo text not null,
  descripcion text,
  activo boolean not null default true,
  vigencia_inicio date,
  vigencia_fin date,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  foto_url text not null,
  categoria text not null default 'cortes',
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  nombre text not null,
  descripcion text,
  precio numeric(10, 2) not null default 0,
  foto_url text,
  disponible boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_appointments_business_inicio
  on public.appointments (business_id, inicio);
create index if not exists idx_appointments_barber_inicio
  on public.appointments (barber_id, inicio);
create index if not exists idx_blocks_business_inicio
  on public.appointment_blocks (business_id, inicio);
create index if not exists idx_services_business on public.services (business_id, orden);
create index if not exists idx_barbers_business on public.barbers (business_id, orden);
create index if not exists idx_profiles_business on public.profiles (business_id);
create index if not exists idx_barber_time_off_business_fechas
  on public.barber_time_off (business_id, fecha_inicio, fecha_fin);
create index if not exists idx_barber_time_off_barber_fechas
  on public.barber_time_off (barber_id, fecha_inicio, fecha_fin);

-- Anti doble-reserva a nivel base de datos: un barbero no puede tener dos
-- citas activas traslapadas, ni por la web ni capturadas a mano.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'appointments_no_overlap'
  ) then
    alter table public.appointments
      add constraint appointments_no_overlap
      exclude using gist (
        barber_id with =,
        tstzrange(inicio, fin) with &&
      ) where (estado in ('pendiente', 'confirmada'));
  end if;
end $$;

-- Una cita (también manual) no puede caer sobre un bloqueo, y un bloqueo
-- no puede caer sobre una cita activa.
create or replace function public.check_appointment_against_blocks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.estado in ('pendiente', 'confirmada') and exists (
    select 1 from public.appointment_blocks b
    where b.business_id = new.business_id
      and (b.barber_id is null or b.barber_id = new.barber_id)
      and tstzrange(b.inicio, b.fin) && tstzrange(new.inicio, new.fin)
  ) then
    raise exception 'Ese horario está bloqueado para este barbero.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_appointments_blocks on public.appointments;
create trigger trg_appointments_blocks
  before insert or update of inicio, fin, barber_id, estado
  on public.appointments
  for each row execute function public.check_appointment_against_blocks();

create or replace function public.check_block_against_appointments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.appointments a
    where a.business_id = new.business_id
      and a.estado in ('pendiente', 'confirmada')
      and (new.barber_id is null or a.barber_id = new.barber_id)
      and tstzrange(a.inicio, a.fin) && tstzrange(new.inicio, new.fin)
  ) then
    raise exception 'Ya hay una cita activa en ese horario; cancélala o muévela antes de bloquear.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_blocks_appointments on public.appointment_blocks;
create trigger trg_blocks_appointments
  before insert or update of inicio, fin, barber_id
  on public.appointment_blocks
  for each row execute function public.check_block_against_appointments();

-- Una cita nueva/movida (también manual) no puede caer en vacaciones de
-- ese barbero. Las citas ya existentes NO se borran al crear vacaciones:
-- el panel avisa el choque para moverlas/cancelarlas a mano.
create or replace function public.check_appointment_against_time_off()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
begin
  if new.estado not in ('pendiente', 'confirmada') then
    return new;
  end if;
  select zona_horaria into v_tz from public.businesses where id = new.business_id;
  if exists (
    select 1 from public.barber_time_off v
    where v.business_id = new.business_id
      and v.barber_id = new.barber_id
      and (new.inicio at time zone coalesce(v_tz, 'America/Mexico_City'))::date
          between v.fecha_inicio and v.fecha_fin
  ) then
    raise exception 'Ese barbero no está disponible en esa fecha. Elige otro día u otro barbero.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_appointments_time_off on public.appointments;
create trigger trg_appointments_time_off
  before insert or update of inicio, fin, barber_id
  on public.appointments
  for each row execute function public.check_appointment_against_time_off();

-- ---------------------------------------------------------------------
-- Helpers de permisos
-- ---------------------------------------------------------------------
create or replace function public.is_business_member(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and business_id = p_business_id
  );
$$;

create or replace function public.is_business_admin(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and business_id = p_business_id and rol = 'admin'
  );
$$;

-- ¿El negocio puede operar (agendar y escribir)? Gracia sí; suspendido
-- es solo lectura y cancelado/apagado no opera. Lo usan RLS y Storage.
create or replace function public.business_is_operable(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.businesses
    where id = p_business_id and activo
      and estado_servicio in ('activo', 'gracia')
  );
$$;

create or replace function public.is_business_slug_admin(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles pr
    join public.businesses b on b.id = pr.business_id
    where pr.id = auth.uid() and pr.rol = 'admin' and b.slug = p_slug
      and b.activo and b.estado_servicio in ('activo', 'gracia')
  );
$$;

-- El negocio NO puede cambiar su estado de pago ni reactivarse solo:
-- un usuario autenticado solo edita configuración; estado_servicio,
-- activo, slug y fechas/motivo de pago solo se cambian desde el SQL
-- Editor / service_role (control manual de AsuFran).
create or replace function public.protect_business_service_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' and (
    new.id is distinct from old.id
    or new.slug is distinct from old.slug
    or new.activo is distinct from old.activo
    or new.estado_servicio is distinct from old.estado_servicio
    or new.fecha_proximo_pago is distinct from old.fecha_proximo_pago
    or new.ultimo_pago_en is distinct from old.ultimo_pago_en
    or new.suspendido_desde is distinct from old.suspendido_desde
    or new.motivo_suspension is distinct from old.motivo_suspension
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'El estado del servicio solo lo modifica AsuFran.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_businesses_protect_service on public.businesses;
create trigger trg_businesses_protect_service
  before update on public.businesses
  for each row execute function public.protect_business_service_fields();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.barbers enable row level security;
alter table public.barber_schedules enable row level security;
alter table public.business_hours enable row level security;
alter table public.special_closures enable row level security;
alter table public.barber_time_off enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_blocks enable row level security;
alter table public.promotions enable row level security;
alter table public.gallery_items enable row level security;
alter table public.products enable row level security;

-- Negocio: público lee marca de negocios no cancelados (suspendido solo
-- marca para pantalla neutra); el miembro lee el suyo siempre (panel
-- solo lectura/exportación). El admin edita configuración solo si el
-- servicio está operable (activo/gracia), nunca en suspensión.
drop policy if exists businesses_public_read on public.businesses;
create policy businesses_public_read on public.businesses
  for select to anon, authenticated
  using ((activo and estado_servicio <> 'cancelado')
         or public.is_business_member(id));
drop policy if exists businesses_admin_update on public.businesses;
create policy businesses_admin_update on public.businesses
  for update to authenticated
  using (public.is_business_admin(id) and public.business_is_operable(id))
  with check (public.is_business_admin(id) and public.business_is_operable(id));

-- Privilegios por columna: anon/authenticated JAMÁS leen motivo_suspension
-- ni fechas de pago directo de la tabla, y el admin solo puede actualizar
-- columnas de configuración (no estado_servicio/activo/slug/pagos).
-- Las fechas de pago las ve el propio negocio vía RPC
-- get_business_service_status. SQL Editor/service_role no se afectan.
revoke all on public.businesses from anon, authenticated;
grant select (
  id, nombre, slug, frase, logo_url, color_acento, whatsapp, direccion,
  url_mapa, url_resenas_google, instagram, facebook, tiktok, zona_horaria,
  anticipacion_minima_horas, dias_maximos_apartar, activo, estado_servicio
) on public.businesses to anon, authenticated;
grant update (
  nombre, frase, logo_url, color_acento, whatsapp, direccion, url_mapa,
  url_resenas_google, instagram, facebook, tiktok, zona_horaria,
  anticipacion_minima_horas, dias_maximos_apartar
) on public.businesses to authenticated;

-- Perfiles: cada quien ve el suyo; el admin administra los de su negocio.
-- El primer admin se inserta desde el SQL Editor (ver docs/fiesco-studio.md).
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_business_admin(business_id));
drop policy if exists profiles_admin_write on public.profiles;
drop policy if exists profiles_admin_insert on public.profiles;
create policy profiles_admin_insert on public.profiles
  for insert to authenticated
  with check (public.is_business_admin(business_id)
              and public.business_is_operable(business_id));
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update to authenticated
  using (public.is_business_admin(business_id)
         and public.business_is_operable(business_id))
  with check (public.is_business_admin(business_id)
              and public.business_is_operable(business_id));
drop policy if exists profiles_admin_delete on public.profiles;
create policy profiles_admin_delete on public.profiles
  for delete to authenticated
  using (public.is_business_admin(business_id)
         and public.business_is_operable(business_id));

-- Tablas de configuración/contenido: lectura pública solo si el negocio
-- puede agendar (activo/gracia); en suspensión el público no ve servicios
-- ni contenido. El miembro siempre lee lo suyo (solo lectura/exportar).
-- Escritura solo admin de ese negocio y solo si está operable.
do $$
declare
  t text;
begin
  foreach t in array array[
    'services', 'barbers', 'barber_schedules', 'business_hours',
    'special_closures', 'promotions', 'gallery_items', 'products'
  ]
  loop
    execute format('drop policy if exists %I_public_read on public.%I', t, t);
    execute format(
      'create policy %I_public_read on public.%I for select to anon, authenticated '
      'using (exists (select 1 from public.businesses b where b.id = business_id '
      'and b.activo and b.estado_servicio in (''activo'', ''gracia'')) '
      'or public.is_business_member(business_id))',
      t, t
    );
    execute format('drop policy if exists %I_admin_write on public.%I', t, t);
    execute format('drop policy if exists %I_admin_insert on public.%I', t, t);
    execute format(
      'create policy %I_admin_insert on public.%I for insert to authenticated '
      'with check (public.is_business_admin(business_id) '
      'and public.business_is_operable(business_id))',
      t, t
    );
    execute format('drop policy if exists %I_admin_update on public.%I', t, t);
    execute format(
      'create policy %I_admin_update on public.%I for update to authenticated '
      'using (public.is_business_admin(business_id) '
      'and public.business_is_operable(business_id)) '
      'with check (public.is_business_admin(business_id) '
      'and public.business_is_operable(business_id))',
      t, t
    );
    execute format('drop policy if exists %I_admin_delete on public.%I', t, t);
    execute format(
      'create policy %I_admin_delete on public.%I for delete to authenticated '
      'using (public.is_business_admin(business_id) '
      'and public.business_is_operable(business_id))',
      t, t
    );
  end loop;
end $$;

-- Vacaciones por barbero: NUNCA lectura pública directa (el motivo puede
-- ser personal). El miembro lee las de su negocio; solo el admin las
-- crea/edita/borra y solo si el servicio está operable. Al cliente solo
-- le llega rango + etiqueta genérica por la RPC get_barber_time_off.
drop policy if exists barber_time_off_member_read on public.barber_time_off;
create policy barber_time_off_member_read on public.barber_time_off
  for select to authenticated
  using (public.is_business_member(business_id));
drop policy if exists barber_time_off_admin_insert on public.barber_time_off;
create policy barber_time_off_admin_insert on public.barber_time_off
  for insert to authenticated
  with check (
    public.is_business_admin(business_id)
    and public.business_is_operable(business_id)
    and exists (
      select 1 from public.barbers b
      where b.id = barber_id and b.business_id = business_id
    )
  );
drop policy if exists barber_time_off_admin_update on public.barber_time_off;
create policy barber_time_off_admin_update on public.barber_time_off
  for update to authenticated
  using (public.is_business_admin(business_id)
         and public.business_is_operable(business_id))
  with check (
    public.is_business_admin(business_id)
    and public.business_is_operable(business_id)
    and exists (
      select 1 from public.barbers b
      where b.id = barber_id and b.business_id = business_id
    )
  );
drop policy if exists barber_time_off_admin_delete on public.barber_time_off;
create policy barber_time_off_admin_delete on public.barber_time_off
  for delete to authenticated
  using (public.is_business_admin(business_id)
         and public.business_is_operable(business_id));

-- Citas y bloqueos: NUNCA públicos (traen teléfonos). El miembro siempre
-- puede LEER lo suyo (suspendido/cancelado: ver y exportar su lista);
-- crear/editar/borrar solo si el servicio está operable (activo/gracia).
-- El público crea citas únicamente por la RPC create_appointment.
drop policy if exists appointments_member_all on public.appointments;
drop policy if exists appointments_member_read on public.appointments;
create policy appointments_member_read on public.appointments
  for select to authenticated
  using (public.is_business_member(business_id));
drop policy if exists appointments_member_insert on public.appointments;
create policy appointments_member_insert on public.appointments
  for insert to authenticated
  with check (public.is_business_member(business_id)
              and public.business_is_operable(business_id));
drop policy if exists appointments_member_update on public.appointments;
create policy appointments_member_update on public.appointments
  for update to authenticated
  using (public.is_business_member(business_id)
         and public.business_is_operable(business_id))
  with check (public.is_business_member(business_id)
              and public.business_is_operable(business_id));
drop policy if exists appointments_member_delete on public.appointments;
create policy appointments_member_delete on public.appointments
  for delete to authenticated
  using (public.is_business_member(business_id)
         and public.business_is_operable(business_id));

drop policy if exists blocks_member_all on public.appointment_blocks;
drop policy if exists blocks_member_read on public.appointment_blocks;
create policy blocks_member_read on public.appointment_blocks
  for select to authenticated
  using (public.is_business_member(business_id));
drop policy if exists blocks_member_insert on public.appointment_blocks;
create policy blocks_member_insert on public.appointment_blocks
  for insert to authenticated
  with check (public.is_business_member(business_id)
              and public.business_is_operable(business_id));
drop policy if exists blocks_member_update on public.appointment_blocks;
create policy blocks_member_update on public.appointment_blocks
  for update to authenticated
  using (public.is_business_member(business_id)
         and public.business_is_operable(business_id))
  with check (public.is_business_member(business_id)
              and public.business_is_operable(business_id));
drop policy if exists blocks_member_delete on public.appointment_blocks;
create policy blocks_member_delete on public.appointment_blocks
  for delete to authenticated
  using (public.is_business_member(business_id)
         and public.business_is_operable(business_id));

-- ---------------------------------------------------------------------
-- RPC del panel: estado de pago del PROPIO negocio (sin motivo interno).
-- Solo miembros de ese negocio; anon y otros negocios no ven nada.
-- ---------------------------------------------------------------------
create or replace function public.get_business_service_status(p_business_slug text)
returns table (
  estado_servicio text,
  fecha_proximo_pago date,
  ultimo_pago_en timestamptz,
  suspendido_desde timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select b.estado_servicio, b.fecha_proximo_pago,
         b.ultimo_pago_en, b.suspendido_desde
  from public.businesses b
  join public.profiles pr on pr.business_id = b.id and pr.id = auth.uid()
  where b.slug = p_business_slug;
$$;

revoke all on function public.get_business_service_status(text) from public;
revoke all on function public.get_business_service_status(text) from anon;
grant execute on function public.get_business_service_status(text) to authenticated;

-- ---------------------------------------------------------------------
-- RPC pública: vacaciones por barbero SIN motivo detallado.
-- Solo barbero, rango y etiqueta genérica para pintar el calendario.
-- ---------------------------------------------------------------------
create or replace function public.get_barber_time_off(p_business_slug text)
returns table (
  barber_id uuid,
  fecha_inicio date,
  fecha_fin date,
  etiqueta_publica text
)
language sql
stable
security definer
set search_path = public
as $$
  select v.barber_id, v.fecha_inicio, v.fecha_fin,
         case when lower(v.motivo) like '%vacacion%'
              then 'Vacaciones' else 'No disponible' end
  from public.barber_time_off v
  join public.businesses b on b.id = v.business_id
  join public.barbers bar on bar.id = v.barber_id and bar.activo
  where b.slug = p_business_slug and b.activo
    and b.estado_servicio in ('activo', 'gracia')
    and v.fecha_fin >= (now() at time zone b.zona_horaria)::date
  order by v.fecha_inicio;
$$;

revoke all on function public.get_barber_time_off(text) from public;
grant execute on function public.get_barber_time_off(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- RPC pública: rangos ocupados sin datos personales
-- ---------------------------------------------------------------------
create or replace function public.get_availability(
  p_business_slug text,
  p_from date,
  p_to date
)
returns table (barber_id uuid, inicio timestamptz, fin timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select a.barber_id, a.inicio, a.fin
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  where b.slug = p_business_slug and b.activo
    and b.estado_servicio in ('activo', 'gracia')
    and a.estado in ('pendiente', 'confirmada')
    and a.inicio < (p_to + 1)::timestamp at time zone b.zona_horaria
    and a.fin > p_from::timestamp at time zone b.zona_horaria
  union all
  select bl.barber_id, bl.inicio, bl.fin
  from public.appointment_blocks bl
  join public.businesses b on b.id = bl.business_id
  where b.slug = p_business_slug and b.activo
    and b.estado_servicio in ('activo', 'gracia')
    and bl.inicio < (p_to + 1)::timestamp at time zone b.zona_horaria
    and bl.fin > p_from::timestamp at time zone b.zona_horaria
  union all
  -- Vacaciones de un barbero como rango ocupado de días completos.
  select v.barber_id,
         v.fecha_inicio::timestamp at time zone b.zona_horaria,
         (v.fecha_fin + 1)::timestamp at time zone b.zona_horaria
  from public.barber_time_off v
  join public.businesses b on b.id = v.business_id
  where b.slug = p_business_slug and b.activo
    and b.estado_servicio in ('activo', 'gracia')
    and v.fecha_inicio <= p_to
    and v.fecha_fin >= p_from;
$$;

-- ---------------------------------------------------------------------
-- RPC pública: crear cita validando TODO en el servidor
-- ---------------------------------------------------------------------
create or replace function public.create_appointment(
  p_business_slug text,
  p_service_id uuid,
  p_barber_id uuid, -- null = sin preferencia
  p_inicio timestamptz,
  p_cliente_nombre text,
  p_cliente_telefono text,
  p_acepta_whatsapp boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_business public.businesses%rowtype;
  v_service public.services%rowtype;
  v_barber public.barbers%rowtype;
  v_fin timestamptz;
  v_local_date date;
  v_local_time time;
  v_end_time time;
  v_weekday int;
  v_hours public.business_hours%rowtype;
  v_phone text;
  v_appointment public.appointments%rowtype;
  v_found boolean := false;
begin
  select * into v_business from public.businesses
  where slug = p_business_slug and activo;
  if not found then
    raise exception 'Negocio no disponible.';
  end if;
  if v_business.estado_servicio not in ('activo', 'gracia') then
    -- Mensaje neutro: nunca mencionar pago/deuda/renta al cliente.
    raise exception 'Esta página está temporalmente no disponible. Contacta directamente al negocio.';
  end if;

  select * into v_service from public.services
  where id = p_service_id and business_id = v_business.id and activo;
  if not found then
    raise exception 'Ese servicio ya no está disponible.';
  end if;

  if coalesce(trim(p_cliente_nombre), '') = '' or length(trim(p_cliente_nombre)) < 2 then
    raise exception 'Escribe tu nombre.';
  end if;
  if not coalesce(p_acepta_whatsapp, false) then
    raise exception 'Acepta que te contacten por WhatsApp para confirmar tu cita.';
  end if;

  v_phone := regexp_replace(coalesce(p_cliente_telefono, ''), '\D', '', 'g');
  if v_phone ~ '^52[0-9]{10}$' then
    v_phone := substring(v_phone from 3);
  end if;
  if v_phone !~ '^[0-9]{10}$' then
    raise exception 'Escribe un teléfono mexicano válido de 10 dígitos.';
  end if;

  v_fin := p_inicio + make_interval(mins => v_service.duracion_minutos);
  v_local_date := (p_inicio at time zone v_business.zona_horaria)::date;
  v_local_time := (p_inicio at time zone v_business.zona_horaria)::time;
  v_end_time := v_local_time + make_interval(mins => v_service.duracion_minutos);
  v_weekday := extract(dow from v_local_date)::int;

  if p_inicio < now() + make_interval(secs => (v_business.anticipacion_minima_horas * 3600)::double precision) then
    raise exception 'Ese horario ya no se puede apartar; elige uno con más anticipación.';
  end if;
  if v_local_date > ((now() at time zone v_business.zona_horaria)::date + v_business.dias_maximos_apartar) then
    raise exception 'Todavía no se puede apartar para esa fecha.';
  end if;

  if exists (
    select 1 from public.special_closures c
    where c.business_id = v_business.id
      and v_local_date between c.fecha_inicio and c.fecha_fin
  ) then
    raise exception 'El negocio está cerrado ese día.';
  end if;

  select * into v_hours from public.business_hours
  where business_id = v_business.id and dia_semana = v_weekday;
  if not found or not v_hours.abierto
     or v_local_time < v_hours.hora_apertura
     or v_end_time > v_hours.hora_cierre then
    raise exception 'Ese horario está fuera del horario de atención.';
  end if;

  -- Buscar barbero válido (el elegido, o el primero libre sin preferencia).
  for v_barber in
    select b.* from public.barbers b
    where b.business_id = v_business.id and b.activo
      and (p_barber_id is null or b.id = p_barber_id)
    order by b.orden, b.nombre
  loop
    if exists (
      select 1 from public.barber_schedules s
      where s.barber_id = v_barber.id
        and s.dia_semana = v_weekday
        and s.trabaja
        and v_local_time >= s.hora_entrada
        and v_end_time <= s.hora_salida
        and (
          s.comida_inicio is null or s.comida_fin is null
          or v_end_time <= s.comida_inicio
          or v_local_time >= s.comida_fin
        )
    ) and not exists (
      select 1 from public.appointments a
      where a.barber_id = v_barber.id
        and a.estado in ('pendiente', 'confirmada')
        and tstzrange(a.inicio, a.fin) && tstzrange(p_inicio, v_fin)
    ) and not exists (
      select 1 from public.barber_time_off v
      where v.business_id = v_business.id
        and v.barber_id = v_barber.id
        and v_local_date between v.fecha_inicio and v.fecha_fin
    ) and not exists (
      select 1 from public.appointment_blocks bl
      where bl.business_id = v_business.id
        and (bl.barber_id is null or bl.barber_id = v_barber.id)
        and tstzrange(bl.inicio, bl.fin) && tstzrange(p_inicio, v_fin)
    ) then
      v_found := true;
      exit;
    end if;
  end loop;

  if not v_found then
    raise exception 'Ese horario ya no está disponible. Elige otro, por favor.';
  end if;

  insert into public.appointments (
    business_id, barber_id, service_id, cliente_nombre, cliente_telefono,
    inicio, fin, estado, origen, acepta_whatsapp
  ) values (
    v_business.id, v_barber.id, v_service.id, trim(p_cliente_nombre), v_phone,
    p_inicio, v_fin, 'pendiente', 'web', true
  )
  returning * into v_appointment;

  return jsonb_build_object(
    'id', v_appointment.id,
    'barber_id', v_appointment.barber_id,
    'barber_nombre', v_barber.nombre,
    'inicio', v_appointment.inicio,
    'fin', v_appointment.fin,
    'estado', v_appointment.estado
  );
exception
  when exclusion_violation then
    raise exception 'Ese horario se acaba de ocupar. Elige otro, por favor.';
end;
$$;

revoke all on function public.get_availability(text, date, date) from public;
grant execute on function public.get_availability(text, date, date) to anon, authenticated;
revoke all on function public.create_appointment(text, uuid, uuid, timestamptz, text, text, boolean) from public;
grant execute on function public.create_appointment(text, uuid, uuid, timestamptz, text, text, boolean) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Storage: fotos de galería/productos/barberos
-- Ruta esperada: gallery/<slug-del-negocio>/<archivo>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

drop policy if exists gallery_public_read on storage.objects;
create policy gallery_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gallery');

drop policy if exists gallery_admin_write on storage.objects;
create policy gallery_admin_write on storage.objects
  for all to authenticated
  using (
    bucket_id = 'gallery'
    and public.is_business_slug_admin((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'gallery'
    and public.is_business_slug_admin((storage.foldername(name))[1])
  );

-- ---------------------------------------------------------------------
-- Seed de Fiesco Studio (datos de ejemplo editables desde el panel;
-- re-correr este SQL no los sobrescribe)
-- ---------------------------------------------------------------------
insert into public.businesses (
  id, nombre, slug, frase, logo_url, color_acento, whatsapp, direccion,
  instagram, zona_horaria, anticipacion_minima_horas, dias_maximos_apartar, activo,
  estado_servicio
) values (
  '10000000-0000-4000-8000-000000000001', 'Fiesco Studio', 'fiesco-studio',
  'Cortes · Barba · Experiencia. Atención enfocada en calidad y detalle, con cita en línea en menos de un minuto.',
  null, '#C6A15B',
  null, 'Cuautitlán Izcalli, Estado de México',
  'https://www.instagram.com/fiesco_studio/', 'America/Mexico_City', 1, 14, true,
  'activo'
) on conflict (id) do nothing;

-- Si Fiesco ya existía antes de las columnas de marca, rellena solo vacíos
-- (no sobrescribe lo que se haya editado desde el panel).
update public.businesses set
  frase = coalesce(frase, 'Cortes · Barba · Experiencia. Atención enfocada en calidad y detalle, con cita en línea en menos de un minuto.'),
  color_acento = coalesce(color_acento, '#C6A15B')
where slug = 'fiesco-studio';

insert into public.services (id, business_id, nombre, descripcion, precio, duracion_minutos, orden) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Corte', 'Corte a tijera y máquina, lavado y peinado.', 250, 45, 1),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Corte + barba', 'Corte completo y arreglo de barba con toalla caliente.', 380, 75, 2),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Barba', 'Perfilado y arreglo de barba.', 180, 30, 3),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Botox capilar', 'Tratamiento de reconstrucción capilar.', 650, 90, 4),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'Alisado', 'Alisado capilar con diagnóstico previo.', 900, 120, 5),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'Diagnóstico capilar', 'Revisión del cabello y recomendación de tratamiento.', 150, 30, 6)
on conflict (id) do nothing;

insert into public.barbers (id, business_id, nombre, especialidad, orden) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Barbero 1', 'Cortes clásicos y fades', 1),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Barbero 2', 'Barba y diseños', 2),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Especialista capilar', 'Botox capilar y alisado', 3)
on conflict (id) do nothing;

-- Horario del negocio: lunes a sábado 10:00-20:00, domingo cerrado.
insert into public.business_hours (id, business_id, dia_semana, abierto, hora_apertura, hora_cierre)
select
  ('50000000-0000-4000-8000-' || lpad(dia::text, 12, '0'))::uuid,
  '10000000-0000-4000-8000-000000000001',
  dia,
  dia <> 0,
  case when dia = 0 then null else time '10:00' end,
  case when dia = 0 then null else time '20:00' end
from generate_series(0, 6) as dia
on conflict (id) do nothing;

-- Turnos: Barbero 1 lun-sáb 10-19 comida 14-15; Barbero 2 mar-sáb 11-20
-- comida 15-16; Especialista mié-sáb 10-18 comida 13-14.
insert into public.barber_schedules
  (id, business_id, barber_id, dia_semana, trabaja, hora_entrada, hora_salida, comida_inicio, comida_fin)
select
  ('40000000-0000-4000-8000-' || lpad((100 + dia)::text, 12, '0'))::uuid,
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  dia, dia between 1 and 6,
  case when dia between 1 and 6 then time '10:00' end,
  case when dia between 1 and 6 then time '19:00' end,
  case when dia between 1 and 6 then time '14:00' end,
  case when dia between 1 and 6 then time '15:00' end
from generate_series(0, 6) as dia
on conflict (id) do nothing;

insert into public.barber_schedules
  (id, business_id, barber_id, dia_semana, trabaja, hora_entrada, hora_salida, comida_inicio, comida_fin)
select
  ('40000000-0000-4000-8000-' || lpad((200 + dia)::text, 12, '0'))::uuid,
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000002',
  dia, dia between 2 and 6,
  case when dia between 2 and 6 then time '11:00' end,
  case when dia between 2 and 6 then time '20:00' end,
  case when dia between 2 and 6 then time '15:00' end,
  case when dia between 2 and 6 then time '16:00' end
from generate_series(0, 6) as dia
on conflict (id) do nothing;

insert into public.barber_schedules
  (id, business_id, barber_id, dia_semana, trabaja, hora_entrada, hora_salida, comida_inicio, comida_fin)
select
  ('40000000-0000-4000-8000-' || lpad((300 + dia)::text, 12, '0'))::uuid,
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000003',
  dia, dia between 3 and 6,
  case when dia between 3 and 6 then time '10:00' end,
  case when dia between 3 and 6 then time '18:00' end,
  case when dia between 3 and 6 then time '13:00' end,
  case when dia between 3 and 6 then time '14:00' end
from generate_series(0, 6) as dia
on conflict (id) do nothing;

insert into public.promotions (id, business_id, titulo, descripcion, orden) values
  ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   'Martes de barba', 'Arreglo de barba con precio especial los martes. Pregunta en el studio.', 1),
  ('60000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001',
   'Diagnóstico capilar', '¿Botox o alisado? Primero revisamos tu cabello y te decimos qué te conviene.', 2)
on conflict (id) do nothing;

insert into public.gallery_items (id, business_id, foto_url, categoria, orden) values
  ('70000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80', 'cortes', 1),
  ('70000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80', 'studio', 2),
  ('70000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80', 'barba', 3),
  ('70000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80', 'barba', 4),
  ('70000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=900&q=80', 'cortes', 5),
  ('70000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1567894340315-735d7c361db0?auto=format&fit=crop&w=900&q=80', 'studio', 6)
on conflict (id) do nothing;

insert into public.products (id, business_id, nombre, descripcion, precio, orden) values
  ('80000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Cera mate', 'Fijación media, acabado natural.', 220, 1),
  ('80000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Aceite para barba', 'Hidrata y da brillo sin dejar grasa.', 260, 2),
  ('80000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Shampoo sin sal', 'Ideal después de botox o alisado.', 240, 3),
  ('80000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Bálsamo para barba', 'Suaviza y ayuda a peinar.', 230, 4)
on conflict (id) do nothing;

-- AsuFran: columnas de mapa para businesses (seguro de re-correr, no borra datos)
alter table public.businesses add column if not exists latitud double precision;
alter table public.businesses add column if not exists longitud double precision;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'businesses_latitud_check') then
    alter table public.businesses add constraint businesses_latitud_check
      check (latitud between -90 and 90);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'businesses_longitud_check') then
    alter table public.businesses add constraint businesses_longitud_check
      check (longitud between -180 and 180);
  end if;
end $$;

grant select (latitud, longitud) on public.businesses to anon, authenticated;
grant update (latitud, longitud) on public.businesses to authenticated;
/*Revisar*/
