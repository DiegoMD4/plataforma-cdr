-- Migración base de CDR Connect.
-- Consolida el esquema y las RPC que ya existían en la base remota antes de
-- adoptar migraciones de Supabase CLI. No editar: los cambios nuevos van en
-- archivos de migración posteriores.

-- ---------------------------------------------------------------------------
-- schema.sql
-- ---------------------------------------------------------------------------

-- CDR Connect — esquema inicial para Supabase PostgreSQL
-- Aplicar en una base de datos nueva desde Supabase SQL Editor.
-- auth.users es provista por Supabase Auth; este archivo no crea usuarios ni credenciales.

create extension if not exists pgcrypto;

do $$ begin create type public.estado_activo as enum ('activa', 'inactiva'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_equipo as enum ('activo', 'en_formacion', 'inactivo', 'suspendido'); exception when duplicate_object then null; end $$;
do $$ begin create type public.sexo_castillista as enum ('M', 'F'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_castillista as enum ('activo', 'inactivo'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_periodo as enum ('abierto', 'cerrado'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_evidencia as enum ('pendiente', 'validada', 'rechazada'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_reporte as enum ('abierto', 'en_proceso', 'enviado', 'en_revision', 'con_observaciones', 'reenviado', 'aprobado', 'cerrado'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_evaluacion as enum ('aprobada', 'publicada'); exception when duplicate_object then null; end $$;
do $$ begin create type public.rol_usuario as enum ('admin_nacional', 'admin_regional', 'admin_zonal', 'lider_equipo', 'supervisor_nacional'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_notificacion as enum ('pendiente', 'enviada', 'leida', 'archivada'); exception when duplicate_object then null; end $$;
do $$ begin create type public.estado_evento as enum ('borrador', 'publicado', 'cancelado', 'finalizado'); exception when duplicate_object then null; end $$;

create table if not exists public.regiones (
  id uuid primary key default gen_random_uuid(),
  codigo varchar(30) not null unique,
  nombre varchar(120) not null,
  descripcion text,
  responsable_nombre varchar(200),
  estado public.estado_activo not null default 'activa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.zonas (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regiones(id) on delete restrict,
  codigo varchar(30) not null unique,
  nombre varchar(120) not null,
  descripcion text,
  responsable_nombre varchar(200),
  estado public.estado_activo not null default 'activa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.iglesias (
  id uuid primary key default gen_random_uuid(),
  zona_id uuid not null references public.zonas(id) on delete restrict,
  codigo varchar(30) not null unique,
  nombre varchar(160) not null,
  direccion text,
  departamento varchar(100),
  municipio varchar(100),
  pastor_nombre varchar(200),
  telefono varchar(30),
  email varchar(254),
  estado public.estado_activo not null default 'activa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cargos (
  id uuid primary key default gen_random_uuid(),
  codigo varchar(40) not null unique,
  nombre varchar(100) not null,
  descripcion text,
  activo boolean not null default true,
  orden smallint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.castillistas (
  id uuid primary key default gen_random_uuid(),
  codigo varchar(40) not null unique,
  nombres varchar(120) not null,
  apellidos varchar(120) not null,
  fecha_nacimiento date,
  sexo public.sexo_castillista,
  telefono varchar(30) not null,
  email varchar(254) not null,
  departamento varchar(100) not null,
  municipio varchar(100) not null,
  direccion text not null,
  fecha_ingreso date not null,
  estado public.estado_castillista not null default 'activo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint castillistas_fecha_ingreso_valida check (fecha_nacimiento is null or fecha_ingreso >= fecha_nacimiento)
);

create unique index if not exists castillistas_email_lower_uidx on public.castillistas (lower(email));
create unique index if not exists castillistas_identidad_uidx on public.castillistas (lower(nombres), lower(apellidos), fecha_nacimiento) where fecha_nacimiento is not null;

create table if not exists public.equipos (
  id uuid primary key default gen_random_uuid(),
  iglesia_id uuid not null references public.iglesias(id) on delete restrict,
  codigo varchar(30) not null unique,
  nombre varchar(160) not null,
  fecha_fundacion date,
  lider_id uuid references public.castillistas(id) on delete set null,
  lider_secundario_id uuid references public.castillistas(id) on delete set null,
  telefono varchar(30),
  email varchar(254),
  estado public.estado_equipo not null default 'en_formacion',
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipo_lideres_distintos check (lider_id is null or lider_secundario_id is null or lider_id <> lider_secundario_id)
);

create unique index if not exists equipos_nombre_iglesia_uidx on public.equipos (iglesia_id, lower(nombre));

create table if not exists public.equipo_miembros (
  id uuid primary key default gen_random_uuid(),
  castillista_id uuid not null references public.castillistas(id) on delete restrict,
  equipo_id uuid not null references public.equipos(id) on delete restrict,
  cargo_id uuid not null references public.cargos(id) on delete restrict,
  fecha_ingreso date not null,
  fecha_salida date,
  created_at timestamptz not null default now(),
  constraint membresia_fechas_validas check (fecha_salida is null or fecha_salida >= fecha_ingreso)
);

create index if not exists equipo_miembros_castillista_fecha_idx on public.equipo_miembros (castillista_id, fecha_ingreso desc);
create index if not exists equipo_miembros_equipo_salida_idx on public.equipo_miembros (equipo_id, fecha_salida);
create unique index if not exists equipo_miembro_actual_unico_uidx on public.equipo_miembros (castillista_id) where fecha_salida is null;

create or replace function public.validar_membresia_equipo()
returns trigger language plpgsql as $$
declare
  v_codigo_cargo varchar(40);
  v_repetido boolean;
begin
  -- Serializa cambios de liderazgo del mismo equipo.
  perform 1 from public.equipos where id = new.equipo_id for update;
  select codigo into v_codigo_cargo from public.cargos where id = new.cargo_id;
  if new.fecha_salida is null and v_codigo_cargo in ('lider', 'sublider') then
    select exists (
      select 1 from public.equipo_miembros em
      join public.cargos c on c.id = em.cargo_id
      where em.equipo_id = new.equipo_id
        and em.fecha_salida is null
        and em.id is distinct from new.id
        and c.codigo = v_codigo_cargo
    ) into v_repetido;
    if v_repetido then raise exception 'El equipo ya tiene una membresía activa con cargo %', v_codigo_cargo; end if;
  end if;
  return new;
end $$;

drop trigger if exists equipo_miembros_validar_liderazgo on public.equipo_miembros;
create trigger equipo_miembros_validar_liderazgo before insert or update of equipo_id, cargo_id, fecha_salida
on public.equipo_miembros for each row execute function public.validar_membresia_equipo();

create table if not exists public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre varchar(200) not null,
  email varchar(254) not null,
  rol public.rol_usuario,
  titulo varchar(120) not null default 'Pendiente de asignación',
  descripcion text not null default '',
  region_id uuid references public.regiones(id) on delete restrict,
  zona_id uuid references public.zonas(id) on delete restrict,
  equipo_id uuid references public.equipos(id) on delete restrict,
  activo boolean not null default true,
  eliminado_logico boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint usuario_activo_requiere_rol check (not activo or rol is not null),
  constraint usuario_eliminado_inactivo check (not eliminado_logico or not activo),
  constraint usuario_ambito_por_rol check (
    (rol is null and region_id is null and zona_id is null and equipo_id is null) or
    (rol = 'admin_regional' and region_id is not null and zona_id is null and equipo_id is null) or
    (rol = 'admin_zonal' and region_id is null and zona_id is not null and equipo_id is null) or
    (rol = 'lider_equipo' and region_id is null and zona_id is null and equipo_id is not null) or
    (rol in ('admin_nacional', 'supervisor_nacional') and region_id is null and zona_id is null and equipo_id is null)
  )
);

create unique index if not exists usuarios_email_activo_uidx
  on public.usuarios (lower(email)) where activo = true;

create index if not exists usuarios_region_rol_idx on public.usuarios (region_id, rol);
create index if not exists usuarios_zona_rol_idx on public.usuarios (zona_id, rol);
create index if not exists usuarios_equipo_rol_idx on public.usuarios (equipo_id, rol);

create table if not exists public.periodos (
  id uuid primary key default gen_random_uuid(),
  clave varchar(7) not null unique,
  nombre varchar(40) not null,
  anio smallint not null,
  mes smallint not null check (mes between 1 and 12),
  fecha_apertura date not null,
  fecha_limite date not null,
  estado public.estado_periodo not null default 'abierto',
  created_at timestamptz not null default now(),
  constraint periodo_fechas_validas check (fecha_limite >= fecha_apertura),
  constraint periodo_clave_formato check (clave ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  constraint periodo_anio_mes_unicos unique (anio, mes)
);

create unique index if not exists periodos_unico_abierto_uidx on public.periodos ((estado)) where estado = 'abierto';

create table if not exists public.categorias_actividad (
  id uuid primary key default gen_random_uuid(),
  codigo varchar(40) not null unique,
  nombre varchar(120) not null,
  descripcion text,
  activa boolean not null default true,
  orden smallint not null default 0
);

create table if not exists public.reportes (
  id uuid primary key default gen_random_uuid(),
  equipo_id uuid not null references public.equipos(id) on delete restrict,
  periodo_id uuid not null references public.periodos(id) on delete restrict,
  estado public.estado_reporte not null default 'abierto',
  fecha_apertura date not null,
  fecha_limite date not null,
  fecha_envio timestamptz,
  responsable_nombre varchar(200) not null,
  observaciones text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reporte_equipo_periodo_unico unique (equipo_id, periodo_id),
  constraint reporte_fechas_validas check (fecha_limite >= fecha_apertura)
);

create index if not exists reportes_periodo_estado_idx on public.reportes (periodo_id, estado);
create index if not exists reportes_equipo_periodo_idx on public.reportes (equipo_id, periodo_id);

create table if not exists public.actividades (
  id uuid primary key default gen_random_uuid(),
  equipo_id uuid not null references public.equipos(id) on delete restrict,
  periodo_id uuid not null references public.periodos(id) on delete restrict,
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  categoria_id uuid not null references public.categorias_actividad(id) on delete restrict,
  nombre varchar(180) not null,
  descripcion text not null,
  fecha date not null,
  lugar varchar(200) not null,
  participantes integer not null check (participantes between 1 and 500),
  responsable_nombre varchar(200) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists actividades_equipo_periodo_idx on public.actividades (equipo_id, periodo_id);
create index if not exists actividades_reporte_fecha_idx on public.actividades (reporte_id, fecha);

create table if not exists public.evidencias (
  id uuid primary key default gen_random_uuid(),
  equipo_id uuid not null references public.equipos(id) on delete restrict,
  actividad_id uuid references public.actividades(id) on delete set null,
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  nombre_original varchar(255) not null,
  ruta_storage varchar(1024) not null,
  tipo_mime varchar(120),
  tamano_bytes bigint check (tamano_bytes is null or tamano_bytes > 0),
  descripcion text not null default '',
  fecha_carga timestamptz not null default now(),
  cargada_por uuid references public.usuarios(id) on delete set null,
  estado_validacion public.estado_evidencia not null default 'pendiente',
  validada_por uuid references public.usuarios(id) on delete set null,
  fecha_validacion timestamptz,
  comentario_validacion text,
  constraint evidencia_validacion_coherente check (
    (estado_validacion = 'pendiente' and validada_por is null and fecha_validacion is null) or
    (estado_validacion <> 'pendiente' and validada_por is not null and fecha_validacion is not null)
  )
);

create index if not exists evidencias_reporte_estado_idx on public.evidencias (reporte_id, estado_validacion);

create table if not exists public.reporte_historial (
  id uuid primary key default gen_random_uuid(),
  reporte_id uuid not null references public.reportes(id) on delete cascade,
  estado public.estado_reporte not null,
  usuario_nombre varchar(200) not null,
  comentario text,
  ocurrido_en timestamptz not null default now()
);

create index if not exists reporte_historial_reporte_fecha_idx on public.reporte_historial (reporte_id, ocurrido_en);

create table if not exists public.plantillas_evaluacion (
  id uuid primary key default gen_random_uuid(),
  codigo varchar(60) not null,
  version varchar(40) not null,
  nombre varchar(160) not null,
  es_oficial boolean not null default false,
  vigente_desde date,
  vigente_hasta date,
  activa boolean not null default false,
  created_at timestamptz not null default now(),
  unique (codigo, version),
  check (vigente_hasta is null or vigente_desde is null or vigente_hasta >= vigente_desde)
);

create unique index if not exists plantillas_evaluacion_unica_activa_uidx on public.plantillas_evaluacion ((activa)) where activa;

create table if not exists public.criterios_evaluacion (
  id uuid primary key default gen_random_uuid(),
  plantilla_id uuid not null references public.plantillas_evaluacion(id) on delete cascade,
  codigo varchar(60) not null,
  nombre varchar(160) not null,
  descripcion text,
  ponderacion numeric(5,2) not null check (ponderacion between 0 and 100),
  orden smallint not null default 0,
  unique (plantilla_id, codigo)
);

create table if not exists public.rangos_calificacion (
  id uuid primary key default gen_random_uuid(),
  plantilla_id uuid not null references public.plantillas_evaluacion(id) on delete cascade,
  letra char(1) not null check (letra in ('A', 'B', 'C', 'D', 'E')),
  minimo numeric(5,2) not null check (minimo between 0 and 100),
  maximo numeric(5,2) not null check (maximo between 0 and 100),
  etiqueta varchar(100) not null,
  descripcion text,
  unique (plantilla_id, letra),
  check (maximo >= minimo)
);

create table if not exists public.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  reporte_id uuid not null references public.reportes(id) on delete restrict,
  equipo_id uuid not null references public.equipos(id) on delete restrict,
  periodo_id uuid not null references public.periodos(id) on delete restrict,
  plantilla_id uuid references public.plantillas_evaluacion(id) on delete set null,
  estado public.estado_evaluacion not null default 'aprobada',
  puntaje_total numeric(5,2) not null check (puntaje_total between 0 and 100),
  calificacion char(1) not null check (calificacion in ('A', 'B', 'C', 'D', 'E')),
  evaluador_nombre varchar(200) not null,
  fecha_evaluacion timestamptz not null default now(),
  fecha_publicacion timestamptz,
  observaciones text not null default '',
  version_criterios varchar(40) not null,
  plantilla_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  constraint evaluacion_publicacion_coherente check ((estado = 'aprobada' and fecha_publicacion is null) or (estado = 'publicada' and fecha_publicacion is not null))
);

create unique index if not exists evaluaciones_una_publicada_por_reporte_uidx on public.evaluaciones (reporte_id) where estado = 'publicada';
create index if not exists evaluaciones_estado_publicacion_idx on public.evaluaciones (estado, fecha_publicacion);
create index if not exists evaluaciones_reporte_fecha_idx on public.evaluaciones (reporte_id, fecha_evaluacion);

create table if not exists public.evaluacion_detalle (
  id uuid primary key default gen_random_uuid(),
  evaluacion_id uuid not null references public.evaluaciones(id) on delete cascade,
  criterio_id uuid references public.criterios_evaluacion(id) on delete set null,
  codigo_criterio varchar(60) not null,
  categoria varchar(160) not null,
  ponderacion numeric(5,2) not null check (ponderacion between 0 and 100),
  puntaje numeric(5,2) not null check (puntaje between 0 and 100),
  comentario text,
  unique (evaluacion_id, codigo_criterio)
);

create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  titulo varchar(180) not null,
  mensaje text not null,
  estado public.estado_notificacion not null default 'pendiente',
  recurso_tipo varchar(60),
  recurso_id uuid,
  creada_en timestamptz not null default now(),
  leida_en timestamptz
);

create index if not exists notificaciones_usuario_estado_idx on public.notificaciones (usuario_id, estado, creada_en desc);

create table if not exists public.eventos (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(180) not null,
  descripcion text,
  lugar varchar(200),
  inicia_en timestamptz not null,
  termina_en timestamptz,
  estado public.estado_evento not null default 'borrador',
  creado_por uuid references public.usuarios(id) on delete set null,
  created_at timestamptz not null default now(),
  check (termina_en is null or termina_en >= inicia_en)
);

create table if not exists public.auditoria (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references public.usuarios(id) on delete set null,
  accion varchar(80) not null,
  modulo varchar(80) not null,
  registro_id uuid,
  valor_anterior jsonb,
  valor_nuevo jsonb,
  ocurrido_en timestamptz not null default now()
);

create index if not exists auditoria_modulo_registro_fecha_idx on public.auditoria (modulo, registro_id, ocurrido_en desc);

-- Comprobar que las claves duplicadas de equipo/reporte/actividad/evidencia coincidan.
create or replace function public.validar_coherencia_reporte()
returns trigger language plpgsql as $$
declare
  v_equipo_id uuid;
  v_periodo_id uuid;
begin
  select equipo_id, periodo_id into v_equipo_id, v_periodo_id
  from public.reportes where id = new.reporte_id;
  if not found then raise exception 'El reporte indicado no existe'; end if;
  if new.equipo_id <> v_equipo_id or new.periodo_id <> v_periodo_id then
    raise exception 'El equipo y período deben coincidir con el reporte';
  end if;
  return new;
end $$;

drop trigger if exists actividades_validar_reporte on public.actividades;
create trigger actividades_validar_reporte before insert or update of equipo_id, periodo_id, reporte_id
on public.actividades for each row execute function public.validar_coherencia_reporte();

drop trigger if exists evaluaciones_validar_reporte on public.evaluaciones;
create trigger evaluaciones_validar_reporte before insert or update of equipo_id, periodo_id, reporte_id
on public.evaluaciones for each row execute function public.validar_coherencia_reporte();

create or replace function public.validar_coherencia_evidencia()
returns trigger language plpgsql as $$
declare
  v_reporte_id uuid;
  v_equipo_id uuid;
begin
  select equipo_id into v_equipo_id from public.reportes where id = new.reporte_id;
  if not found then raise exception 'El reporte indicado no existe'; end if;
  if new.equipo_id <> v_equipo_id then raise exception 'El equipo debe coincidir con el reporte'; end if;
  if new.actividad_id is not null then
    select reporte_id, equipo_id into v_reporte_id, v_equipo_id from public.actividades where id = new.actividad_id;
    if not found or v_reporte_id <> new.reporte_id or v_equipo_id <> new.equipo_id then
      raise exception 'La actividad debe pertenecer al equipo y reporte indicados';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists evidencias_validar_referencias on public.evidencias;
create trigger evidencias_validar_referencias before insert or update of equipo_id, actividad_id, reporte_id
on public.evidencias for each row execute function public.validar_coherencia_evidencia();

-- Nota: RLS y sus políticas se agregan al conectar la autenticación y revisar el alcance real.
-- No habilitar RLS sin políticas, porque bloquearía el acceso de la aplicación.

-- ---------------------------------------------------------------------------
-- supabase/rls.sql
-- ---------------------------------------------------------------------------

-- Seguridad por ámbito para CDR Connect.
-- Ejecutar después de schema.sql. Las tablas se dejan en lectura hasta que
-- las mutaciones pasen a RPC transaccionales; así el cliente no puede saltarse
-- las reglas de flujo escribiendo directamente por la Data API.

create or replace function public.cdr_perfil_actual()
returns table (rol public.rol_usuario, region_id uuid, zona_id uuid, equipo_id uuid)
language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select u.rol, u.region_id, u.zona_id, u.equipo_id
  from public.usuarios u
  where u.id = auth.uid() and u.activo = true
  limit 1
$$;

create or replace function public.cdr_puede_ver_region(p_region_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.cdr_perfil_actual() u
    where u.rol in ('admin_nacional', 'supervisor_nacional')
       or (u.rol = 'admin_regional' and u.region_id = p_region_id)
       or (u.rol = 'admin_zonal' and exists (
         select 1 from public.zonas z where z.id = u.zona_id and z.region_id = p_region_id
       ))
       or (u.rol = 'lider_equipo' and exists (
         select 1 from public.equipos e
         join public.iglesias i on i.id = e.iglesia_id
         join public.zonas z on z.id = i.zona_id
         where e.id = u.equipo_id and z.region_id = p_region_id
       ))
  )
$$;

create or replace function public.cdr_puede_ver_zona(p_zona_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.cdr_perfil_actual() u
    join public.zonas z on z.id = p_zona_id
    where u.rol in ('admin_nacional', 'supervisor_nacional')
       or (u.rol = 'admin_regional' and u.region_id = z.region_id)
       or (u.rol = 'admin_zonal' and u.zona_id = z.id)
       or (u.rol = 'lider_equipo' and exists (
         select 1 from public.equipos e
         join public.iglesias i on i.id = e.iglesia_id
         where e.id = u.equipo_id and i.zona_id = z.id
       ))
  )
$$;

create or replace function public.cdr_puede_ver_iglesia(p_iglesia_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.iglesias i
    where i.id = p_iglesia_id and public.cdr_puede_ver_zona(i.zona_id)
  )
$$;

create or replace function public.cdr_puede_ver_equipo(p_equipo_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.equipos e
    join public.iglesias i on i.id = e.iglesia_id
    join public.zonas z on z.id = i.zona_id
    cross join public.cdr_perfil_actual() u
    where e.id = p_equipo_id
      and (
        u.rol in ('admin_nacional', 'supervisor_nacional')
        or (u.rol = 'admin_regional' and u.region_id = z.region_id)
        or (u.rol = 'admin_zonal' and u.zona_id = z.id)
        or (u.rol = 'lider_equipo' and u.equipo_id = e.id)
      )
  )
$$;

create or replace function public.cdr_puede_supervisar_equipo(p_equipo_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.cdr_perfil_actual() u
    where u.rol <> 'lider_equipo' and public.cdr_puede_ver_equipo(p_equipo_id)
  )
$$;

grant execute on function public.cdr_perfil_actual() to authenticated;
grant execute on function public.cdr_puede_ver_region(uuid) to authenticated;
grant execute on function public.cdr_puede_ver_zona(uuid) to authenticated;
grant execute on function public.cdr_puede_ver_iglesia(uuid) to authenticated;
grant execute on function public.cdr_puede_ver_equipo(uuid) to authenticated;
grant execute on function public.cdr_puede_supervisar_equipo(uuid) to authenticated;

alter table public.usuarios enable row level security;
alter table public.regiones enable row level security;
alter table public.zonas enable row level security;
alter table public.iglesias enable row level security;
alter table public.equipos enable row level security;
alter table public.cargos enable row level security;
alter table public.castillistas enable row level security;
alter table public.equipo_miembros enable row level security;
alter table public.periodos enable row level security;
alter table public.categorias_actividad enable row level security;
alter table public.reportes enable row level security;
alter table public.actividades enable row level security;
alter table public.evidencias enable row level security;
alter table public.reporte_historial enable row level security;
alter table public.plantillas_evaluacion enable row level security;
alter table public.criterios_evaluacion enable row level security;
alter table public.rangos_calificacion enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.evaluacion_detalle enable row level security;
alter table public.notificaciones enable row level security;
alter table public.eventos enable row level security;
alter table public.auditoria enable row level security;

grant select on public.usuarios, public.regiones, public.zonas, public.iglesias,
  public.equipos, public.cargos, public.castillistas, public.equipo_miembros,
  public.periodos, public.categorias_actividad, public.reportes, public.actividades,
  public.evidencias, public.reporte_historial, public.plantillas_evaluacion,
  public.criterios_evaluacion, public.rangos_calificacion, public.evaluaciones,
  public.evaluacion_detalle, public.notificaciones, public.eventos, public.auditoria
to authenticated;

drop policy if exists usuarios_ver_perfil_propio on public.usuarios;
create policy usuarios_ver_perfil_propio on public.usuarios
for select to authenticated using (id = auth.uid() and activo = true);

drop policy if exists regiones_ver_ambito on public.regiones;
create policy regiones_ver_ambito on public.regiones
for select to authenticated using (public.cdr_puede_ver_region(id));

drop policy if exists zonas_ver_ambito on public.zonas;
create policy zonas_ver_ambito on public.zonas
for select to authenticated using (public.cdr_puede_ver_zona(id));

drop policy if exists iglesias_ver_ambito on public.iglesias;
create policy iglesias_ver_ambito on public.iglesias
for select to authenticated using (public.cdr_puede_ver_iglesia(id));

drop policy if exists equipos_ver_ambito on public.equipos;
create policy equipos_ver_ambito on public.equipos
for select to authenticated using (public.cdr_puede_ver_equipo(id));

drop policy if exists cargos_lectura_autenticada on public.cargos;
create policy cargos_lectura_autenticada on public.cargos
for select to authenticated using (true);

drop policy if exists castillistas_ver_ambito on public.castillistas;
create policy castillistas_ver_ambito on public.castillistas
for select to authenticated using (
  exists (
    select 1 from public.equipo_miembros em
    where em.castillista_id = castillistas.id
      and public.cdr_puede_ver_equipo(em.equipo_id)
  )
);

drop policy if exists equipo_miembros_ver_ambito on public.equipo_miembros;
create policy equipo_miembros_ver_ambito on public.equipo_miembros
for select to authenticated using (public.cdr_puede_ver_equipo(equipo_id));

drop policy if exists periodos_lectura_autenticada on public.periodos;
create policy periodos_lectura_autenticada on public.periodos
for select to authenticated using (true);

drop policy if exists categorias_lectura_autenticada on public.categorias_actividad;
create policy categorias_lectura_autenticada on public.categorias_actividad
for select to authenticated using (true);

drop policy if exists reportes_ver_ambito on public.reportes;
create policy reportes_ver_ambito on public.reportes
for select to authenticated using (public.cdr_puede_ver_equipo(equipo_id));

drop policy if exists actividades_ver_ambito on public.actividades;
create policy actividades_ver_ambito on public.actividades
for select to authenticated using (public.cdr_puede_ver_equipo(equipo_id));

drop policy if exists evidencias_ver_ambito on public.evidencias;
create policy evidencias_ver_ambito on public.evidencias
for select to authenticated using (public.cdr_puede_ver_equipo(equipo_id));

drop policy if exists reporte_historial_ver_ambito on public.reporte_historial;
create policy reporte_historial_ver_ambito on public.reporte_historial
for select to authenticated using (
  exists (select 1 from public.reportes r where r.id = reporte_id and public.cdr_puede_ver_equipo(r.equipo_id))
);

drop policy if exists plantillas_lectura_autenticada on public.plantillas_evaluacion;
create policy plantillas_lectura_autenticada on public.plantillas_evaluacion
for select to authenticated using (true);

drop policy if exists criterios_lectura_autenticada on public.criterios_evaluacion;
create policy criterios_lectura_autenticada on public.criterios_evaluacion
for select to authenticated using (true);

drop policy if exists rangos_lectura_autenticada on public.rangos_calificacion;
create policy rangos_lectura_autenticada on public.rangos_calificacion
for select to authenticated using (true);

drop policy if exists evaluaciones_ver_ambito on public.evaluaciones;
create policy evaluaciones_ver_ambito on public.evaluaciones
for select to authenticated using (public.cdr_puede_ver_equipo(equipo_id));

drop policy if exists evaluacion_detalle_ver_ambito on public.evaluacion_detalle;
create policy evaluacion_detalle_ver_ambito on public.evaluacion_detalle
for select to authenticated using (
  exists (select 1 from public.evaluaciones e where e.id = evaluacion_id and public.cdr_puede_ver_equipo(e.equipo_id))
);

drop policy if exists notificaciones_ver_propias on public.notificaciones;
create policy notificaciones_ver_propias on public.notificaciones
for select to authenticated using (usuario_id = auth.uid());

drop policy if exists eventos_ver_nacionales on public.eventos;
create policy eventos_ver_nacionales on public.eventos
for select to authenticated using (
  estado = 'publicado' or exists (
    select 1 from public.cdr_perfil_actual() u
    where u.rol in ('admin_nacional', 'supervisor_nacional')
  )
);

drop policy if exists auditoria_ver_supervision on public.auditoria;
create policy auditoria_ver_supervision on public.auditoria
for select to authenticated using (
  exists (select 1 from public.cdr_perfil_actual() u where u.rol in ('admin_nacional', 'supervisor_nacional'))
);

-- ---------------------------------------------------------------------------
-- supabase/acciones-reportes.sql
-- ---------------------------------------------------------------------------

-- RPC transaccionales para el ciclo de actividades, reportes y evaluaciones.
-- Ejecutar después de schema.sql, seed.sql y rls.sql.
-- Las funciones son SECURITY DEFINER y verifican el usuario/ámbito antes de mutar.

create or replace function public.cdr_puede_editar_equipo(p_equipo_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select exists (
    select 1 from public.cdr_perfil_actual() u
    where public.cdr_puede_ver_equipo(p_equipo_id)
      and u.rol in ('admin_nacional', 'admin_regional', 'admin_zonal', 'lider_equipo')
  )
$$;

create or replace function public.cdr_registrar_actividad(
  p_reporte_id uuid,
  p_categoria_id uuid,
  p_nombre text,
  p_descripcion text,
  p_fecha date,
  p_lugar text,
  p_participantes integer,
  p_responsable text
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_reporte public.reportes%rowtype;
  v_usuario_nombre text;
  v_actividad_id uuid;
begin
  if auth.uid() is null then raise exception 'Se requiere sesión'; end if;
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found then raise exception 'El reporte no existe'; end if;
  if not public.cdr_puede_editar_equipo(v_reporte.equipo_id) then raise exception 'Sin permiso para este equipo'; end if;
  if p_fecha is null or p_fecha < v_reporte.fecha_apertura or p_fecha > v_reporte.fecha_limite then
    raise exception 'La fecha de actividad no corresponde al período del reporte';
  end if;
  if v_reporte.estado not in ('abierto', 'en_proceso', 'con_observaciones') then
    raise exception 'El reporte no admite cambios en su estado actual';
  end if;
  if not exists (select 1 from public.categorias_actividad c where c.id = p_categoria_id and c.activa) then
    raise exception 'La categoría no existe o está inactiva';
  end if;
  if length(trim(coalesce(p_nombre, ''))) < 3 or length(trim(coalesce(p_descripcion, ''))) < 10
     or length(trim(coalesce(p_lugar, ''))) < 3 or length(trim(coalesce(p_responsable, ''))) < 3
     or p_participantes not between 1 and 500 then
    raise exception 'La actividad tiene campos obligatorios no válidos';
  end if;
  select u.nombre into v_usuario_nombre from public.usuarios u where u.id = auth.uid();

  insert into public.actividades (
    equipo_id, periodo_id, reporte_id, categoria_id, nombre, descripcion,
    fecha, lugar, participantes, responsable_nombre
  ) values (
    v_reporte.equipo_id, v_reporte.periodo_id, v_reporte.id, p_categoria_id,
    trim(p_nombre), trim(p_descripcion), p_fecha, trim(p_lugar), p_participantes, trim(p_responsable)
  ) returning id into v_actividad_id;

  if v_reporte.estado = 'abierto' then
    update public.reportes set estado = 'en_proceso', updated_at = now() where id = v_reporte.id;
    insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
    values (v_reporte.id, 'en_proceso', coalesce(v_usuario_nombre, 'Usuario'), 'El equipo comenzó a registrar actividades.');
  end if;
  return v_actividad_id;
end $$;

create or replace function public.cdr_enviar_reporte(p_reporte_id uuid)
returns public.estado_reporte language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_reporte public.reportes%rowtype;
  v_rol public.rol_usuario;
  v_equipo_id uuid;
  v_estado public.estado_reporte;
  v_nombre text;
begin
  if auth.uid() is null then raise exception 'Se requiere sesión'; end if;
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found then raise exception 'El reporte no existe'; end if;
  select u.rol, u.equipo_id, u.nombre into v_rol, v_equipo_id, v_nombre
  from public.usuarios u where u.id = auth.uid() and u.activo;
  if v_rol is distinct from 'lider_equipo' or v_equipo_id is distinct from v_reporte.equipo_id then raise exception 'Solo el líder de ese equipo puede enviar el reporte'; end if;
  if v_reporte.estado not in ('abierto', 'en_proceso', 'con_observaciones') then raise exception 'El reporte no se puede enviar en su estado actual'; end if;
  if not exists (select 1 from public.actividades a where a.reporte_id = v_reporte.id) then
    raise exception 'Registra al menos una actividad antes de enviar';
  end if;

  v_estado := case when v_reporte.estado = 'con_observaciones' then 'reenviado'::public.estado_reporte else 'enviado'::public.estado_reporte end;
  update public.reportes set estado = v_estado, fecha_envio = now(), responsable_nombre = v_nombre, updated_at = now() where id = v_reporte.id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_reporte.id, v_estado, v_nombre, case when v_estado = 'reenviado' then 'Reporte corregido y reenviado para revisión.' else 'Reporte mensual enviado para revisión.' end);
  return v_estado;
end $$;

create or replace function public.cdr_iniciar_revision(p_reporte_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_reporte public.reportes%rowtype; v_nombre text;
begin
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found or not public.cdr_puede_supervisar_equipo(v_reporte.equipo_id) then raise exception 'Reporte inexistente o fuera del ámbito'; end if;
  if v_reporte.estado not in ('enviado', 'reenviado') then raise exception 'El reporte no está listo para revisión'; end if;
  select nombre into v_nombre from public.usuarios where id = auth.uid();
  update public.reportes set estado = 'en_revision', updated_at = now() where id = v_reporte.id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_reporte.id, 'en_revision', coalesce(v_nombre, 'Usuario'), 'Revisión iniciada por el equipo supervisor.');
end $$;

create or replace function public.cdr_observar_reporte(p_reporte_id uuid, p_observacion text)
returns void language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_reporte public.reportes%rowtype; v_nombre text;
begin
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found or not public.cdr_puede_supervisar_equipo(v_reporte.equipo_id) then raise exception 'Reporte inexistente o fuera del ámbito'; end if;
  if v_reporte.estado <> 'en_revision' then raise exception 'Solo se puede observar un reporte en revisión'; end if;
  if length(trim(coalesce(p_observacion, ''))) < 10 or length(p_observacion) > 1000 then raise exception 'Las observaciones deben tener entre 10 y 1000 caracteres'; end if;
  select nombre into v_nombre from public.usuarios where id = auth.uid();
  update public.reportes set estado = 'con_observaciones', observaciones = trim(p_observacion), updated_at = now() where id = v_reporte.id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_reporte.id, 'con_observaciones', coalesce(v_nombre, 'Usuario'), trim(p_observacion));
end $$;

create or replace function public.cdr_registrar_evaluacion(
  p_reporte_id uuid,
  p_puntajes jsonb,
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_reporte public.reportes%rowtype;
  v_usuario_nombre text;
  v_plantilla public.plantillas_evaluacion%rowtype;
  v_criterio public.criterios_evaluacion%rowtype;
  v_rango public.rangos_calificacion%rowtype;
  v_puntaje numeric;
  v_total_peso numeric := 0;
  v_total_ponderado numeric := 0;
  v_total numeric(5,2);
  v_calificacion char(1);
  v_evaluacion_id uuid;
  v_snapshot jsonb;
begin
  if auth.uid() is null then raise exception 'Se requiere sesión'; end if;
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found or not public.cdr_puede_supervisar_equipo(v_reporte.equipo_id) then raise exception 'Reporte inexistente o fuera del ámbito'; end if;
  if v_reporte.estado <> 'en_revision' then raise exception 'Solo se puede evaluar un reporte en revisión'; end if;
  if length(coalesce(p_observaciones, '')) > 1000 or jsonb_typeof(p_puntajes) <> 'object' then raise exception 'Datos de evaluación no válidos'; end if;
  select p.* into v_plantilla from public.plantillas_evaluacion p where p.codigo = 'rubrica-cdr-demo' and p.version = 'demo-v1';
  if not found then raise exception 'No se encontró la rúbrica demo instalada'; end if;
  select nombre into v_usuario_nombre from public.usuarios where id = auth.uid();

  for v_criterio in select c.* from public.criterios_evaluacion c where c.plantilla_id = v_plantilla.id order by c.orden loop
    if not (p_puntajes ? v_criterio.codigo) then raise exception 'Falta puntaje para %', v_criterio.codigo; end if;
    begin v_puntaje := (p_puntajes ->> v_criterio.codigo)::numeric;
    exception when others then raise exception 'Puntaje no válido para %', v_criterio.codigo; end;
    if v_puntaje < 0 or v_puntaje > 100 or trunc(v_puntaje) <> v_puntaje then raise exception 'Puntaje fuera de rango para %', v_criterio.codigo; end if;
    v_total_peso := v_total_peso + v_criterio.ponderacion;
    v_total_ponderado := v_total_ponderado + v_puntaje * v_criterio.ponderacion;
  end loop;
  if v_total_peso <= 0 then raise exception 'La plantilla no tiene ponderaciones válidas'; end if;
  v_total := round(v_total_ponderado / v_total_peso, 0);
  select r.* into v_rango from public.rangos_calificacion r
  where r.plantilla_id = v_plantilla.id and v_total between r.minimo and r.maximo;
  if not found then raise exception 'No hay rango de calificación para el puntaje'; end if;

  select jsonb_build_object(
    'codigo', v_plantilla.codigo, 'version', v_plantilla.version,
    'nombre', v_plantilla.nombre, 'es_oficial', v_plantilla.es_oficial,
    'criterios', coalesce((select jsonb_agg(jsonb_build_object('codigo', codigo, 'nombre', nombre, 'descripcion', descripcion, 'ponderacion', ponderacion, 'puntaje', (p_puntajes ->> codigo)::numeric) order by orden) from public.criterios_evaluacion where plantilla_id = v_plantilla.id), '[]'::jsonb),
    'rangos', coalesce((select jsonb_agg(jsonb_build_object('letra', letra, 'minimo', minimo, 'maximo', maximo, 'etiqueta', etiqueta) order by minimo desc) from public.rangos_calificacion where plantilla_id = v_plantilla.id), '[]'::jsonb)
  ) into v_snapshot;

  insert into public.evaluaciones (
    reporte_id, equipo_id, periodo_id, plantilla_id, estado, puntaje_total,
    calificacion, evaluador_nombre, fecha_evaluacion, observaciones,
    version_criterios, plantilla_snapshot
  ) values (
    v_reporte.id, v_reporte.equipo_id, v_reporte.periodo_id, v_plantilla.id, 'aprobada',
    v_total, v_rango.letra, coalesce(v_usuario_nombre, 'Usuario'), now(), coalesce(trim(p_observaciones), ''),
    v_plantilla.version, v_snapshot
  ) returning id into v_evaluacion_id;

  insert into public.evaluacion_detalle (evaluacion_id, criterio_id, codigo_criterio, categoria, ponderacion, puntaje)
  select v_evaluacion_id, c.id, c.codigo, c.nombre, c.ponderacion, (p_puntajes ->> c.codigo)::numeric
  from public.criterios_evaluacion c where c.plantilla_id = v_plantilla.id;

  update public.reportes set estado = 'aprobado', updated_at = now() where id = v_reporte.id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_reporte.id, 'aprobado', coalesce(v_usuario_nombre, 'Usuario'), format('Evaluación registrada: %s%% (%s).', v_total, v_rango.letra));
  return v_evaluacion_id;
end $$;

create or replace function public.cdr_publicar_evaluacion(p_evaluacion_id uuid)
returns void language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_evaluacion public.evaluaciones%rowtype;
  v_nombre text;
begin
  select e.* into v_evaluacion from public.evaluaciones e where e.id = p_evaluacion_id for update;
  if not found or not public.cdr_puede_supervisar_equipo(v_evaluacion.equipo_id) then raise exception 'Evaluación inexistente o fuera del ámbito'; end if;
  if v_evaluacion.estado <> 'aprobada' then raise exception 'La evaluación ya fue publicada'; end if;
  perform 1 from public.reportes r where r.id = v_evaluacion.reporte_id and r.estado = 'aprobado' for update;
  if not found then raise exception 'El reporte debe estar aprobado antes de publicar'; end if;
  select nombre into v_nombre from public.usuarios where id = auth.uid();
  update public.evaluaciones set estado = 'publicada', fecha_publicacion = now() where id = v_evaluacion.id;
  update public.reportes set estado = 'cerrado', updated_at = now() where id = v_evaluacion.reporte_id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_evaluacion.reporte_id, 'cerrado', coalesce(v_nombre, 'Usuario'), format('Calificación publicada: %s%% (%s).', v_evaluacion.puntaje_total, v_evaluacion.calificacion));
end $$;

revoke all on function public.cdr_puede_editar_equipo(uuid) from public, anon;
revoke all on function public.cdr_registrar_actividad(uuid, uuid, text, text, date, text, integer, text) from public, anon;
revoke all on function public.cdr_enviar_reporte(uuid) from public, anon;
revoke all on function public.cdr_iniciar_revision(uuid) from public, anon;
revoke all on function public.cdr_observar_reporte(uuid, text) from public, anon;
revoke all on function public.cdr_registrar_evaluacion(uuid, jsonb, text) from public, anon;
revoke all on function public.cdr_publicar_evaluacion(uuid) from public, anon;

grant execute on function public.cdr_registrar_actividad(uuid, uuid, text, text, date, text, integer, text) to authenticated;
grant execute on function public.cdr_enviar_reporte(uuid) to authenticated;
grant execute on function public.cdr_iniciar_revision(uuid) to authenticated;
grant execute on function public.cdr_observar_reporte(uuid, text) to authenticated;
grant execute on function public.cdr_registrar_evaluacion(uuid, jsonb, text) to authenticated;
grant execute on function public.cdr_publicar_evaluacion(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- supabase/acciones-organizacion.sql
-- ---------------------------------------------------------------------------

-- RPC transaccionales para crear equipos y registrar castillistas/membresías.
-- Ejecutar después de schema.sql, seed.sql, rls.sql y acciones-reportes.sql.

create or replace function public.cdr_crear_equipo(
  p_iglesia_id uuid,
  p_nombre text,
  p_fecha_fundacion date,
  p_estado public.estado_equipo,
  p_telefono text default '',
  p_email text default '',
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_region_id uuid;
  v_region_codigo text;
  v_prefijo text;
  v_siguiente integer;
  v_codigo text;
  v_equipo_id uuid;
  v_periodo public.periodos%rowtype;
  v_telefono_iglesia text;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then raise exception 'Tu perfil no puede crear equipos'; end if;
  if not public.cdr_puede_ver_iglesia(p_iglesia_id) then raise exception 'Iglesia inexistente o fuera de tu ámbito'; end if;
  if exists (select 1 from public.iglesias where id = p_iglesia_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una iglesia inactiva.';
  end if;
  if p_fecha_fundacion is null or p_fecha_fundacion > current_date or length(trim(coalesce(p_nombre, ''))) < 3 then raise exception 'Datos del equipo no válidos'; end if;

  select r.id, r.codigo, i.telefono into v_region_id, v_region_codigo, v_telefono_iglesia
  from public.iglesias i join public.zonas z on z.id = i.zona_id join public.regiones r on r.id = z.region_id
  where i.id = p_iglesia_id;
  v_prefijo := upper(nullif(split_part(v_region_codigo, '-', 2), ''));
  if v_prefijo is null then v_prefijo := upper(left(regexp_replace(v_region_codigo, '[^A-Za-z]', '', 'g'), 3)); end if;

  perform pg_advisory_xact_lock(hashtext('cdr-equipo-' || v_region_id::text));
  select coalesce(max((regexp_match(e.codigo, '-([0-9]+)$'))[1]::integer), 0) + 1 into v_siguiente
  from public.equipos e
  join public.iglesias i on i.id = e.iglesia_id
  join public.zonas z on z.id = i.zona_id
  where z.region_id = v_region_id and e.codigo like 'CDR-' || v_prefijo || '-%';
  v_codigo := 'CDR-' || v_prefijo || '-' || lpad(v_siguiente::text, 2, '0');

  insert into public.equipos (iglesia_id, codigo, nombre, fecha_fundacion, telefono, email, estado, observaciones)
  values (p_iglesia_id, v_codigo, trim(p_nombre), p_fecha_fundacion,
    coalesce(nullif(trim(p_telefono), ''), v_telefono_iglesia, ''), nullif(trim(coalesce(p_email, '')), ''),
    p_estado, trim(coalesce(p_observaciones, '')))
  returning id into v_equipo_id;

  select * into v_periodo from public.periodos where estado = 'abierto' for share;
  if not found then raise exception 'No hay un período abierto para iniciar el reporte'; end if;
  insert into public.reportes (equipo_id, periodo_id, estado, fecha_apertura, fecha_limite, responsable_nombre)
  values (v_equipo_id, v_periodo.id, 'abierto', v_periodo.fecha_apertura, v_periodo.fecha_limite, v_usuario.nombre);
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  select r.id, 'abierto', v_usuario.nombre, 'Equipo creado y período abierto para el registro de actividades.'
  from public.reportes r where r.equipo_id = v_equipo_id and r.periodo_id = v_periodo.id;
  return v_equipo_id;
end $$;

create or replace function public.cdr_crear_castillista(
  p_equipo_id uuid,
  p_cargo_codigo text,
  p_nombres text,
  p_apellidos text,
  p_fecha_nacimiento date,
  p_sexo public.sexo_castillista,
  p_telefono text,
  p_email text,
  p_departamento text,
  p_municipio text,
  p_direccion text,
  p_fecha_ingreso date
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_cargo_id uuid;
  v_codigo text;
  v_siguiente integer;
  v_castillista_id uuid;
  v_lider_anterior uuid;
  v_sublider_anterior uuid;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal', 'lider_equipo')
     or not public.cdr_puede_ver_equipo(p_equipo_id) then raise exception 'No tienes permiso para agregar castillistas a este equipo'; end if;
  if exists (select 1 from public.equipos where id = p_equipo_id and estado not in ('activo', 'en_formacion')) then
    raise exception 'No se puede registrar castillistas en un equipo inactivo o suspendido.';
  end if;
  if p_fecha_ingreso < p_fecha_nacimiento or p_fecha_ingreso > current_date then raise exception 'Fechas del castillista no válidas'; end if;
  select id into v_cargo_id from public.cargos where codigo = p_cargo_codigo and activo;
  if v_cargo_id is null then raise exception 'El cargo no existe o está inactivo'; end if;

  perform pg_advisory_xact_lock(hashtext('cdr-castillista-codigo'));
  select coalesce(max((regexp_match(c.codigo, '^CAS-([0-9]+)$'))[1]::integer), 0) + 1 into v_siguiente
  from public.castillistas c;
  v_codigo := 'CAS-' || lpad(v_siguiente::text, 4, '0');

  insert into public.castillistas (
    codigo, nombres, apellidos, fecha_nacimiento, sexo, telefono, email,
    departamento, municipio, direccion, fecha_ingreso, estado
  ) values (
    v_codigo, trim(p_nombres), trim(p_apellidos), p_fecha_nacimiento, p_sexo,
    trim(p_telefono), lower(trim(p_email)), trim(p_departamento), trim(p_municipio),
    trim(p_direccion), p_fecha_ingreso, 'activo'
  ) returning id into v_castillista_id;

  -- Demote the previous holder first so partial unique indexes remain valid.
  perform 1 from public.equipos where id = p_equipo_id for update;
  select lider_id, lider_secundario_id into v_lider_anterior, v_sublider_anterior
  from public.equipos where id = p_equipo_id;

  if p_cargo_codigo = 'lider' and v_lider_anterior is not null then
    update public.equipo_miembros em set cargo_id = (
      select c.id from public.cargos c where c.codigo =
        case when v_sublider_anterior is null then 'sublider' else 'integrante' end
    )
    where em.equipo_id = p_equipo_id and em.castillista_id = v_lider_anterior and em.fecha_salida is null;
  elsif p_cargo_codigo = 'sublider' and v_sublider_anterior is not null then
    update public.equipo_miembros em set cargo_id = (select c.id from public.cargos c where c.codigo = 'integrante')
    where em.equipo_id = p_equipo_id and em.castillista_id = v_sublider_anterior and em.fecha_salida is null;
  end if;

  insert into public.equipo_miembros (castillista_id, equipo_id, cargo_id, fecha_ingreso)
  values (v_castillista_id, p_equipo_id, v_cargo_id, p_fecha_ingreso);

  if p_cargo_codigo = 'lider' then
    update public.equipos set lider_id = v_castillista_id,
      lider_secundario_id = case when v_sublider_anterior is not null then v_sublider_anterior when v_lider_anterior is not null then v_lider_anterior else null end,
      updated_at = now()
    where id = p_equipo_id;
  elsif p_cargo_codigo = 'sublider' then
    update public.equipos set lider_secundario_id = v_castillista_id, updated_at = now() where id = p_equipo_id;
  end if;
  return v_castillista_id;
end $$;

revoke all on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) from public, anon;
revoke all on function public.cdr_crear_castillista(uuid, text, text, text, date, public.sexo_castillista, text, text, text, text, text, date) from public, anon;
grant execute on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) to authenticated;
grant execute on function public.cdr_crear_castillista(uuid, text, text, text, date, public.sexo_castillista, text, text, text, text, text, date) to authenticated;

-- ---------------------------------------------------------------------------
-- supabase/acciones-estructura.sql
-- ---------------------------------------------------------------------------

-- RPC de configuración inicial de la jerarquía nacional.
-- Solo admin_nacional puede crear regiones, zonas e iglesias.

create or replace function public.cdr_crear_region(
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear regiones';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de región no válido';
  end if;
  insert into public.regiones (codigo, nombre, descripcion, responsable_nombre)
  values (upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_descripcion, '')), nullif(trim(coalesce(p_responsable_nombre, '')), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_zona(
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear zonas';
  end if;
  if not exists (select 1 from public.regiones where id = p_region_id) then raise exception 'La región indicada no existe'; end if;
  if exists (select 1 from public.regiones where id = p_region_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de zona no válido';
  end if;
  insert into public.zonas (region_id, codigo, nombre, descripcion, responsable_nombre)
  values (p_region_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_descripcion, '')), nullif(trim(coalesce(p_responsable_nombre, '')), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_iglesia(
  p_zona_id uuid,
  p_codigo text,
  p_nombre text,
  p_direccion text default '',
  p_departamento text default '',
  p_municipio text default '',
  p_pastor_nombre text default '',
  p_telefono text default '',
  p_email text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear iglesias';
  end if;
  if not exists (select 1 from public.zonas where id = p_zona_id) then raise exception 'La zona indicada no existe'; end if;
  if exists (select 1 from public.zonas where id = p_zona_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una zona inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de iglesia no válido';
  end if;
  insert into public.iglesias (
    zona_id, codigo, nombre, direccion, departamento, municipio, pastor_nombre, telefono, email
  ) values (
    p_zona_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_direccion, '')),
    trim(coalesce(p_departamento, '')), trim(coalesce(p_municipio, '')),
    nullif(trim(coalesce(p_pastor_nombre, '')), ''), nullif(trim(coalesce(p_telefono, '')), ''),
    nullif(lower(trim(coalesce(p_email, ''))), '')
  ) returning id into v_id;
  return v_id;
end $$;

revoke all on function public.cdr_crear_region(text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_zona(uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.cdr_crear_region(text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_zona(uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- supabase/gestion-estructura.sql
-- ---------------------------------------------------------------------------

-- Gestión de la estructura organizativa (regiones, zonas, iglesias y equipos).
-- Funciones idempotentes: ejecutar después de schema.sql, seed.sql, rls.sql y
-- acciones-reportes.sql. Incluye las definiciones actualizadas de las RPC de
-- creación para rechazar padres inactivos.

-- ---------------------------------------------------------------------------
-- RPC de creación (actualizadas para validar padres activos)
-- ---------------------------------------------------------------------------

create or replace function public.cdr_crear_zona(
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear zonas';
  end if;
  if not exists (select 1 from public.regiones where id = p_region_id) then raise exception 'La región indicada no existe'; end if;
  if exists (select 1 from public.regiones where id = p_region_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de zona no válido';
  end if;
  insert into public.zonas (region_id, codigo, nombre, descripcion, responsable_nombre)
  values (p_region_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_descripcion, '')), nullif(trim(coalesce(p_responsable_nombre, '')), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_iglesia(
  p_zona_id uuid,
  p_codigo text,
  p_nombre text,
  p_direccion text default '',
  p_departamento text default '',
  p_municipio text default '',
  p_pastor_nombre text default '',
  p_telefono text default '',
  p_email text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear iglesias';
  end if;
  if not exists (select 1 from public.zonas where id = p_zona_id) then raise exception 'La zona indicada no existe'; end if;
  if exists (select 1 from public.zonas where id = p_zona_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una zona inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de iglesia no válido';
  end if;
  insert into public.iglesias (
    zona_id, codigo, nombre, direccion, departamento, municipio, pastor_nombre, telefono, email
  ) values (
    p_zona_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_direccion, '')),
    trim(coalesce(p_departamento, '')), trim(coalesce(p_municipio, '')),
    nullif(trim(coalesce(p_pastor_nombre, '')), ''), nullif(trim(coalesce(p_telefono, '')), ''),
    nullif(lower(trim(coalesce(p_email, ''))), '')
  ) returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_equipo(
  p_iglesia_id uuid,
  p_nombre text,
  p_fecha_fundacion date,
  p_estado public.estado_equipo,
  p_telefono text default '',
  p_email text default '',
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_region_id uuid;
  v_region_codigo text;
  v_prefijo text;
  v_siguiente integer;
  v_codigo text;
  v_equipo_id uuid;
  v_periodo public.periodos%rowtype;
  v_telefono_iglesia text;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then raise exception 'Tu perfil no puede crear equipos'; end if;
  if not public.cdr_puede_ver_iglesia(p_iglesia_id) then raise exception 'Iglesia inexistente o fuera de tu ámbito'; end if;
  if exists (select 1 from public.iglesias where id = p_iglesia_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una iglesia inactiva.';
  end if;
  if p_fecha_fundacion is null or p_fecha_fundacion > current_date or length(trim(coalesce(p_nombre, ''))) < 3 then raise exception 'Datos del equipo no válidos'; end if;

  select r.id, r.codigo, i.telefono into v_region_id, v_region_codigo, v_telefono_iglesia
  from public.iglesias i join public.zonas z on z.id = i.zona_id join public.regiones r on r.id = z.region_id
  where i.id = p_iglesia_id;
  v_prefijo := upper(nullif(split_part(v_region_codigo, '-', 2), ''));
  if v_prefijo is null then v_prefijo := upper(left(regexp_replace(v_region_codigo, '[^A-Za-z]', '', 'g'), 3)); end if;

  perform pg_advisory_xact_lock(hashtext('cdr-equipo-' || v_region_id::text));
  select coalesce(max((regexp_match(e.codigo, '-([0-9]+)$'))[1]::integer), 0) + 1 into v_siguiente
  from public.equipos e
  join public.iglesias i on i.id = e.iglesia_id
  join public.zonas z on z.id = i.zona_id
  where z.region_id = v_region_id and e.codigo like 'CDR-' || v_prefijo || '-%';
  v_codigo := 'CDR-' || v_prefijo || '-' || lpad(v_siguiente::text, 2, '0');

  insert into public.equipos (iglesia_id, codigo, nombre, fecha_fundacion, telefono, email, estado, observaciones)
  values (p_iglesia_id, v_codigo, trim(p_nombre), p_fecha_fundacion,
    coalesce(nullif(trim(p_telefono), ''), v_telefono_iglesia, ''), nullif(trim(coalesce(p_email, '')), ''),
    p_estado, trim(coalesce(p_observaciones, '')))
  returning id into v_equipo_id;

  select * into v_periodo from public.periodos where estado = 'abierto' for share;
  if not found then raise exception 'No hay un período abierto para iniciar el reporte'; end if;
  insert into public.reportes (equipo_id, periodo_id, estado, fecha_apertura, fecha_limite, responsable_nombre)
  values (v_equipo_id, v_periodo.id, 'abierto', v_periodo.fecha_apertura, v_periodo.fecha_limite, v_usuario.nombre);
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  select r.id, 'abierto', v_usuario.nombre, 'Equipo creado y período abierto para el registro de actividades.'
  from public.reportes r where r.equipo_id = v_equipo_id and r.periodo_id = v_periodo.id;
  return v_equipo_id;
end $$;

-- ---------------------------------------------------------------------------
-- RPC de edición y cambio de estado: regiones, zonas e iglesias
-- Solo admin_nacional. No se modifica el estado de los hijos en cascada.
-- ---------------------------------------------------------------------------

create or replace function public.cdr_actualizar_region(
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  if not exists (select 1 from public.regiones where id = p_region_id) then
    raise exception 'La región indicada no existe';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de región no válido';
  end if;
  update public.regiones
  set codigo = upper(trim(p_codigo)),
      nombre = trim(p_nombre),
      descripcion = trim(coalesce(p_descripcion, '')),
      responsable_nombre = nullif(trim(coalesce(p_responsable_nombre, '')), ''),
      updated_at = now()
  where id = p_region_id;
  return p_region_id;
end $$;

create or replace function public.cdr_cambiar_estado_region(
  p_region_id uuid,
  p_estado public.estado_activo
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  if p_estado is null then raise exception 'Estado de región no válido'; end if;
  if not exists (select 1 from public.regiones where id = p_region_id) then
    raise exception 'La región indicada no existe';
  end if;
  update public.regiones
  set estado = p_estado,
      updated_at = now()
  where id = p_region_id;
  return p_region_id;
end $$;

create or replace function public.cdr_actualizar_zona(
  p_zona_id uuid,
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_actual public.zonas%rowtype;
  v_region public.regiones%rowtype;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  select * into v_actual from public.zonas where id = p_zona_id for update;
  if not found then raise exception 'La zona indicada no existe'; end if;
  select * into v_region from public.regiones where id = p_region_id;
  if not found then raise exception 'La región indicada no existe'; end if;
  if p_region_id <> v_actual.region_id and v_region.estado <> 'activa' then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de zona no válido';
  end if;
  update public.zonas
  set region_id = p_region_id,
      codigo = upper(trim(p_codigo)),
      nombre = trim(p_nombre),
      descripcion = trim(coalesce(p_descripcion, '')),
      responsable_nombre = nullif(trim(coalesce(p_responsable_nombre, '')), ''),
      updated_at = now()
  where id = p_zona_id;
  return p_zona_id;
end $$;

create or replace function public.cdr_cambiar_estado_zona(
  p_zona_id uuid,
  p_estado public.estado_activo
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  if p_estado is null then raise exception 'Estado de zona no válido'; end if;
  if not exists (select 1 from public.zonas where id = p_zona_id) then
    raise exception 'La zona indicada no existe';
  end if;
  update public.zonas
  set estado = p_estado,
      updated_at = now()
  where id = p_zona_id;
  return p_zona_id;
end $$;

create or replace function public.cdr_actualizar_iglesia(
  p_iglesia_id uuid,
  p_zona_id uuid,
  p_codigo text,
  p_nombre text,
  p_direccion text default '',
  p_departamento text default '',
  p_municipio text default '',
  p_pastor_nombre text default '',
  p_telefono text default '',
  p_email text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_actual public.iglesias%rowtype;
  v_zona public.zonas%rowtype;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  select * into v_actual from public.iglesias where id = p_iglesia_id for update;
  if not found then raise exception 'La iglesia indicada no existe'; end if;
  select * into v_zona from public.zonas where id = p_zona_id;
  if not found then raise exception 'La zona indicada no existe'; end if;
  if p_zona_id <> v_actual.zona_id and v_zona.estado <> 'activa' then
    raise exception 'No se puede asignar un registro a una zona inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de iglesia no válido';
  end if;
  update public.iglesias
  set zona_id = p_zona_id,
      codigo = upper(trim(p_codigo)),
      nombre = trim(p_nombre),
      direccion = trim(coalesce(p_direccion, '')),
      departamento = trim(coalesce(p_departamento, '')),
      municipio = trim(coalesce(p_municipio, '')),
      pastor_nombre = nullif(trim(coalesce(p_pastor_nombre, '')), ''),
      telefono = nullif(trim(coalesce(p_telefono, '')), ''),
      email = nullif(lower(trim(coalesce(p_email, ''))), ''),
      updated_at = now()
  where id = p_iglesia_id;
  return p_iglesia_id;
end $$;

create or replace function public.cdr_cambiar_estado_iglesia(
  p_iglesia_id uuid,
  p_estado public.estado_activo
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  if p_estado is null then raise exception 'Estado de iglesia no válido'; end if;
  if not exists (select 1 from public.iglesias where id = p_iglesia_id) then
    raise exception 'La iglesia indicada no existe';
  end if;
  update public.iglesias
  set estado = p_estado,
      updated_at = now()
  where id = p_iglesia_id;
  return p_iglesia_id;
end $$;

-- ---------------------------------------------------------------------------
-- RPC de edición y cambio de estado: equipos
-- admin_nacional, admin_regional y admin_zonal dentro de su ámbito.
-- No se modifica el código automático del equipo.
-- ---------------------------------------------------------------------------

create or replace function public.cdr_actualizar_equipo(
  p_equipo_id uuid,
  p_iglesia_id uuid,
  p_nombre text,
  p_fecha_fundacion date,
  p_estado public.estado_equipo,
  p_telefono text default '',
  p_email text default '',
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_actual public.equipos%rowtype;
  v_telefono_iglesia text;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then
    raise exception 'Tu perfil no puede editar equipos';
  end if;
  if not public.cdr_puede_ver_equipo(p_equipo_id) then
    raise exception 'Equipo inexistente o fuera de tu ámbito';
  end if;
  select * into v_actual from public.equipos where id = p_equipo_id for update;
  if not found then raise exception 'El equipo indicado no existe'; end if;
  if not public.cdr_puede_ver_iglesia(p_iglesia_id) then
    raise exception 'Iglesia inexistente o fuera de tu ámbito';
  end if;
  select i.telefono into v_telefono_iglesia from public.iglesias i where i.id = p_iglesia_id;
  if p_iglesia_id <> v_actual.iglesia_id and exists (
    select 1 from public.iglesias where id = p_iglesia_id and estado <> 'activa'
  ) then
    raise exception 'No se puede asignar un registro a una iglesia inactiva.';
  end if;
  if p_estado is null then raise exception 'Estado del equipo no válido'; end if;
  if p_fecha_fundacion is null or p_fecha_fundacion > current_date or length(trim(coalesce(p_nombre, ''))) < 3 then
    raise exception 'Datos del equipo no válidos';
  end if;
  update public.equipos
  set iglesia_id = p_iglesia_id,
      nombre = trim(p_nombre),
      fecha_fundacion = p_fecha_fundacion,
      estado = p_estado,
      telefono = coalesce(nullif(trim(coalesce(p_telefono, '')), ''), nullif(trim(coalesce(v_telefono_iglesia, '')), ''), ''),
      email = nullif(lower(trim(coalesce(p_email, ''))), ''),
      observaciones = trim(coalesce(p_observaciones, '')),
      updated_at = now()
  where id = p_equipo_id;
  return p_equipo_id;
end $$;

create or replace function public.cdr_cambiar_estado_equipo(
  p_equipo_id uuid,
  p_estado public.estado_equipo
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then
    raise exception 'Tu perfil no puede editar equipos';
  end if;
  if p_estado is null then raise exception 'Estado del equipo no válido'; end if;
  if not public.cdr_puede_ver_equipo(p_equipo_id) then
    raise exception 'Equipo inexistente o fuera de tu ámbito';
  end if;
  update public.equipos
  set estado = p_estado,
      updated_at = now()
  where id = p_equipo_id;
  return p_equipo_id;
end $$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke all on function public.cdr_crear_zona(uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) from public, anon;

revoke all on function public.cdr_actualizar_region(uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_cambiar_estado_region(uuid, public.estado_activo) from public, anon;
revoke all on function public.cdr_actualizar_zona(uuid, uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_cambiar_estado_zona(uuid, public.estado_activo) from public, anon;
revoke all on function public.cdr_actualizar_iglesia(uuid, uuid, text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.cdr_cambiar_estado_iglesia(uuid, public.estado_activo) from public, anon;
revoke all on function public.cdr_actualizar_equipo(uuid, uuid, text, date, public.estado_equipo, text, text, text) from public, anon;
revoke all on function public.cdr_cambiar_estado_equipo(uuid, public.estado_equipo) from public, anon;

grant execute on function public.cdr_crear_zona(uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) to authenticated;

grant execute on function public.cdr_actualizar_region(uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_cambiar_estado_region(uuid, public.estado_activo) to authenticated;
grant execute on function public.cdr_actualizar_zona(uuid, uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_cambiar_estado_zona(uuid, public.estado_activo) to authenticated;
grant execute on function public.cdr_actualizar_iglesia(uuid, uuid, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.cdr_cambiar_estado_iglesia(uuid, public.estado_activo) to authenticated;
grant execute on function public.cdr_actualizar_equipo(uuid, uuid, text, date, public.estado_equipo, text, text, text) to authenticated;
grant execute on function public.cdr_cambiar_estado_equipo(uuid, public.estado_equipo) to authenticated;

-- ---------------------------------------------------------------------------
-- supabase/gestion-castillistas.sql
-- ---------------------------------------------------------------------------

-- Gestión de estado de castillistas para CDR Connect.
-- Aplicar después de rls.sql y acciones-organizacion.sql.
-- Solo cambia castillistas.estado; conserva membresías e historial.

create or replace function public.cdr_cambiar_estado_castillista(
  p_castillista_id uuid,
  p_estado public.estado_castillista
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_equipo_id uuid;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal', 'lider_equipo') then
    raise exception 'Tu perfil no puede editar castillistas';
  end if;
  if p_estado is null then raise exception 'Estado del castillista no válido'; end if;

  select em.equipo_id into v_equipo_id
  from public.equipo_miembros em
  where em.castillista_id = p_castillista_id
    and em.fecha_salida is null
  limit 1;

  if v_equipo_id is null or not public.cdr_puede_ver_equipo(v_equipo_id) then
    raise exception 'Castillista inexistente o fuera de tu ámbito';
  end if;

  update public.castillistas
  set estado = p_estado,
      updated_at = now()
  where id = p_castillista_id;

  return p_castillista_id;
end $$;

revoke all on function public.cdr_cambiar_estado_castillista(uuid, public.estado_castillista) from public, anon;
grant execute on function public.cdr_cambiar_estado_castillista(uuid, public.estado_castillista) to authenticated;

-- ---------------------------------------------------------------------------
-- supabase/registro-usuarios.sql
-- ---------------------------------------------------------------------------

-- Ejecutar una vez en proyectos existentes para habilitar cuentas pendientes.
alter table public.usuarios alter column rol drop not null;
alter table public.usuarios alter column titulo set default 'Pendiente de asignación';
alter table public.usuarios alter column descripcion set default '';

alter table public.usuarios drop constraint if exists usuario_activo_requiere_rol;
alter table public.usuarios add constraint usuario_activo_requiere_rol check (not activo or rol is not null);
alter table public.usuarios drop constraint if exists usuario_ambito_por_rol;
alter table public.usuarios add constraint usuario_ambito_por_rol check (
  (rol is null and region_id is null and zona_id is null and equipo_id is null) or
  (rol = 'admin_regional' and region_id is not null and zona_id is null and equipo_id is null) or
  (rol = 'admin_zonal' and region_id is null and zona_id is not null and equipo_id is null) or
  (rol = 'lider_equipo' and region_id is null and zona_id is null and equipo_id is not null) or
  (rol in ('admin_nacional', 'supervisor_nacional') and region_id is null and zona_id is null and equipo_id is null)
);

-- Los perfiles inactivos conservan su correo histórico; solo se impide repetir
-- un correo entre perfiles activos. Antes de ejecutarlo, resolver duplicados activos.
create unique index if not exists usuarios_email_activo_uidx
  on public.usuarios (lower(email)) where activo = true;

-- ---------------------------------------------------------------------------
-- supabase/gestion-usuarios.sql
-- ---------------------------------------------------------------------------

-- Ejecutar una vez en proyectos existentes para habilitar la gestión de usuarios y la baja lógica.
alter table public.usuarios
  add column if not exists eliminado_logico boolean not null default false;

-- En el modelo previo, los perfiles con rol e inactivos representaban bajas lógicas.
update public.usuarios set eliminado_logico = true where activo = false and rol is not null;

alter table public.usuarios drop constraint if exists usuario_eliminado_inactivo;
alter table public.usuarios add constraint usuario_eliminado_inactivo
  check (not eliminado_logico or not activo);

-- Los eventos y su historial sobreviven al borrado de la cuenta creadora.
alter table public.eventos alter column creado_por drop not null;
alter table public.eventos drop constraint if exists eventos_creado_por_fkey;
alter table public.eventos add constraint eventos_creado_por_fkey
  foreign key (creado_por) references public.usuarios(id) on delete set null;

-- ---------------------------------------------------------------------------
-- supabase/estructura-operativa.sql
-- ---------------------------------------------------------------------------

-- Estado efectivo de la estructura organizativa.
-- Un registro está operativo solo si él mismo y todos sus ancestros están activos.
-- No existe cascada: desactivar un padre conserva el estado propio de sus hijos,
-- pero bloquea nuevas operaciones bajo su rama.
--
-- Funciones idempotentes: ejecutar después de schema.sql, seed.sql, rls.sql,
-- acciones-reportes.sql, acciones-organizacion.sql y gestion-estructura.sql.

-- ---------------------------------------------------------------------------
-- Helpers de operatividad
-- ---------------------------------------------------------------------------

create or replace function public.cdr_motivo_equipo_no_operativo(p_equipo_id uuid)
returns text language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select case
    when e.id is null or e.estado not in ('activo', 'en_formacion') then 'equipo_inactivo'
    when i.id is null or i.estado <> 'activa' then 'iglesia_inactiva'
    when z.id is null or z.estado <> 'activa' then 'zona_inactiva'
    when r.id is null or r.estado <> 'activa' then 'region_inactiva'
    else null
  end
  from (select 1) as base
  left join public.equipos e on e.id = p_equipo_id
  left join public.iglesias i on i.id = e.iglesia_id
  left join public.zonas z on z.id = i.zona_id
  left join public.regiones r on r.id = z.region_id
$$;

create or replace function public.cdr_equipo_operativo(p_equipo_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
set row_security = off
as $$
  select public.cdr_motivo_equipo_no_operativo(p_equipo_id) is null
$$;

-- ---------------------------------------------------------------------------
-- Creación de estructura: validan la cadena completa de ancestros
-- ---------------------------------------------------------------------------

create or replace function public.cdr_crear_zona(
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear zonas';
  end if;
  if not exists (select 1 from public.regiones where id = p_region_id) then raise exception 'La región indicada no existe'; end if;
  if exists (select 1 from public.regiones where id = p_region_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de zona no válido';
  end if;
  insert into public.zonas (region_id, codigo, nombre, descripcion, responsable_nombre)
  values (p_region_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_descripcion, '')), nullif(trim(coalesce(p_responsable_nombre, '')), ''))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_iglesia(
  p_zona_id uuid,
  p_codigo text,
  p_nombre text,
  p_direccion text default '',
  p_departamento text default '',
  p_municipio text default '',
  p_pastor_nombre text default '',
  p_telefono text default '',
  p_email text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_id uuid;
  v_region_estado public.estado_activo;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede crear iglesias';
  end if;
  if not exists (select 1 from public.zonas where id = p_zona_id) then raise exception 'La zona indicada no existe'; end if;
  if exists (select 1 from public.zonas where id = p_zona_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una zona inactiva.';
  end if;
  select r.estado into v_region_estado
  from public.zonas z join public.regiones r on r.id = z.region_id
  where z.id = p_zona_id;
  if v_region_estado is null or v_region_estado <> 'activa' then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de iglesia no válido';
  end if;
  insert into public.iglesias (
    zona_id, codigo, nombre, direccion, departamento, municipio, pastor_nombre, telefono, email
  ) values (
    p_zona_id, upper(trim(p_codigo)), trim(p_nombre), trim(coalesce(p_direccion, '')),
    trim(coalesce(p_departamento, '')), trim(coalesce(p_municipio, '')),
    nullif(trim(coalesce(p_pastor_nombre, '')), ''), nullif(trim(coalesce(p_telefono, '')), ''),
    nullif(lower(trim(coalesce(p_email, ''))), '')
  ) returning id into v_id;
  return v_id;
end $$;

create or replace function public.cdr_crear_equipo(
  p_iglesia_id uuid,
  p_nombre text,
  p_fecha_fundacion date,
  p_estado public.estado_equipo,
  p_telefono text default '',
  p_email text default '',
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_region_id uuid;
  v_region_codigo text;
  v_prefijo text;
  v_siguiente integer;
  v_codigo text;
  v_equipo_id uuid;
  v_periodo public.periodos%rowtype;
  v_telefono_iglesia text;
  v_ancestro_inactivo text;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then raise exception 'Tu perfil no puede crear equipos'; end if;
  if not public.cdr_puede_ver_iglesia(p_iglesia_id) then raise exception 'Iglesia inexistente o fuera de tu ámbito'; end if;
  if exists (select 1 from public.iglesias where id = p_iglesia_id and estado <> 'activa') then
    raise exception 'No se puede asignar un registro a una iglesia inactiva.';
  end if;
  select case
    when z.estado <> 'activa' then 'zona'
    when r.estado <> 'activa' then 'region'
    else null
  end into v_ancestro_inactivo
  from public.iglesias i
  join public.zonas z on z.id = i.zona_id
  join public.regiones r on r.id = z.region_id
  where i.id = p_iglesia_id;
  if v_ancestro_inactivo = 'zona' then
    raise exception 'No se puede asignar un registro a una zona inactiva.';
  elsif v_ancestro_inactivo = 'region' then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if p_fecha_fundacion is null or p_fecha_fundacion > current_date or length(trim(coalesce(p_nombre, ''))) < 3 then raise exception 'Datos del equipo no válidos'; end if;

  select r.id, r.codigo, i.telefono into v_region_id, v_region_codigo, v_telefono_iglesia
  from public.iglesias i join public.zonas z on z.id = i.zona_id join public.regiones r on r.id = z.region_id
  where i.id = p_iglesia_id;
  v_prefijo := upper(nullif(split_part(v_region_codigo, '-', 2), ''));
  if v_prefijo is null then v_prefijo := upper(left(regexp_replace(v_region_codigo, '[^A-Za-z]', '', 'g'), 3)); end if;

  perform pg_advisory_xact_lock(hashtext('cdr-equipo-' || v_region_id::text));
  select coalesce(max((regexp_match(e.codigo, '-([0-9]+)$'))[1]::integer), 0) + 1 into v_siguiente
  from public.equipos e
  join public.iglesias i on i.id = e.iglesia_id
  join public.zonas z on z.id = i.zona_id
  where z.region_id = v_region_id and e.codigo like 'CDR-' || v_prefijo || '-%';
  v_codigo := 'CDR-' || v_prefijo || '-' || lpad(v_siguiente::text, 2, '0');

  insert into public.equipos (iglesia_id, codigo, nombre, fecha_fundacion, telefono, email, estado, observaciones)
  values (p_iglesia_id, v_codigo, trim(p_nombre), p_fecha_fundacion,
    coalesce(nullif(trim(p_telefono), ''), v_telefono_iglesia, ''), nullif(trim(coalesce(p_email, '')), ''),
    p_estado, trim(coalesce(p_observaciones, '')))
  returning id into v_equipo_id;

  select * into v_periodo from public.periodos where estado = 'abierto' for share;
  if not found then raise exception 'No hay un período abierto para iniciar el reporte'; end if;
  insert into public.reportes (equipo_id, periodo_id, estado, fecha_apertura, fecha_limite, responsable_nombre)
  values (v_equipo_id, v_periodo.id, 'abierto', v_periodo.fecha_apertura, v_periodo.fecha_limite, v_usuario.nombre);
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  select r.id, 'abierto', v_usuario.nombre, 'Equipo creado y período abierto para el registro de actividades.'
  from public.reportes r where r.equipo_id = v_equipo_id and r.periodo_id = v_periodo.id;
  return v_equipo_id;
end $$;

-- ---------------------------------------------------------------------------
-- Edición de estructura: validan la cadena completa al reasignar el padre
-- ---------------------------------------------------------------------------

create or replace function public.cdr_actualizar_zona(
  p_zona_id uuid,
  p_region_id uuid,
  p_codigo text,
  p_nombre text,
  p_descripcion text default '',
  p_responsable_nombre text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_actual public.zonas%rowtype;
  v_region public.regiones%rowtype;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  select * into v_actual from public.zonas where id = p_zona_id for update;
  if not found then raise exception 'La zona indicada no existe'; end if;
  select * into v_region from public.regiones where id = p_region_id;
  if not found then raise exception 'La región indicada no existe'; end if;
  if p_region_id <> v_actual.region_id and v_region.estado <> 'activa' then
    raise exception 'No se puede asignar un registro a una región inactiva.';
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de zona no válido';
  end if;
  update public.zonas
  set region_id = p_region_id,
      codigo = upper(trim(p_codigo)),
      nombre = trim(p_nombre),
      descripcion = trim(coalesce(p_descripcion, '')),
      responsable_nombre = nullif(trim(coalesce(p_responsable_nombre, '')), ''),
      updated_at = now()
  where id = p_zona_id;
  return p_zona_id;
end $$;

create or replace function public.cdr_actualizar_iglesia(
  p_iglesia_id uuid,
  p_zona_id uuid,
  p_codigo text,
  p_nombre text,
  p_direccion text default '',
  p_departamento text default '',
  p_municipio text default '',
  p_pastor_nombre text default '',
  p_telefono text default '',
  p_email text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_actual public.iglesias%rowtype;
  v_zona public.zonas%rowtype;
  v_region_estado public.estado_activo;
begin
  if not exists (select 1 from public.usuarios where id = auth.uid() and activo and rol = 'admin_nacional') then
    raise exception 'Solo el administrador nacional puede gestionar la estructura';
  end if;
  select * into v_actual from public.iglesias where id = p_iglesia_id for update;
  if not found then raise exception 'La iglesia indicada no existe'; end if;
  select * into v_zona from public.zonas where id = p_zona_id;
  if not found then raise exception 'La zona indicada no existe'; end if;
  if p_zona_id <> v_actual.zona_id then
    if v_zona.estado <> 'activa' then
      raise exception 'No se puede asignar un registro a una zona inactiva.';
    end if;
    select r.estado into v_region_estado from public.regiones r where r.id = v_zona.region_id;
    if v_region_estado is null or v_region_estado <> 'activa' then
      raise exception 'No se puede asignar un registro a una región inactiva.';
    end if;
  end if;
  if length(trim(coalesce(p_codigo, ''))) < 3 or length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Código o nombre de iglesia no válido';
  end if;
  update public.iglesias
  set zona_id = p_zona_id,
      codigo = upper(trim(p_codigo)),
      nombre = trim(p_nombre),
      direccion = trim(coalesce(p_direccion, '')),
      departamento = trim(coalesce(p_departamento, '')),
      municipio = trim(coalesce(p_municipio, '')),
      pastor_nombre = nullif(trim(coalesce(p_pastor_nombre, '')), ''),
      telefono = nullif(trim(coalesce(p_telefono, '')), ''),
      email = nullif(lower(trim(coalesce(p_email, ''))), ''),
      updated_at = now()
  where id = p_iglesia_id;
  return p_iglesia_id;
end $$;

create or replace function public.cdr_actualizar_equipo(
  p_equipo_id uuid,
  p_iglesia_id uuid,
  p_nombre text,
  p_fecha_fundacion date,
  p_estado public.estado_equipo,
  p_telefono text default '',
  p_email text default '',
  p_observaciones text default ''
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_actual public.equipos%rowtype;
  v_telefono_iglesia text;
  v_ancestro_inactivo text;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal') then
    raise exception 'Tu perfil no puede editar equipos';
  end if;
  if not public.cdr_puede_ver_equipo(p_equipo_id) then
    raise exception 'Equipo inexistente o fuera de tu ámbito';
  end if;
  select * into v_actual from public.equipos where id = p_equipo_id for update;
  if not found then raise exception 'El equipo indicado no existe'; end if;
  if not public.cdr_puede_ver_iglesia(p_iglesia_id) then
    raise exception 'Iglesia inexistente o fuera de tu ámbito';
  end if;
  select i.telefono into v_telefono_iglesia from public.iglesias i where i.id = p_iglesia_id;
  if p_iglesia_id <> v_actual.iglesia_id then
    if exists (select 1 from public.iglesias where id = p_iglesia_id and estado <> 'activa') then
      raise exception 'No se puede asignar un registro a una iglesia inactiva.';
    end if;
    select case
      when z.estado <> 'activa' then 'zona'
      when r.estado <> 'activa' then 'region'
      else null
    end into v_ancestro_inactivo
    from public.iglesias i
    join public.zonas z on z.id = i.zona_id
    join public.regiones r on r.id = z.region_id
    where i.id = p_iglesia_id;
    if v_ancestro_inactivo = 'zona' then
      raise exception 'No se puede asignar un registro a una zona inactiva.';
    elsif v_ancestro_inactivo = 'region' then
      raise exception 'No se puede asignar un registro a una región inactiva.';
    end if;
  end if;
  if p_estado is null then raise exception 'Estado del equipo no válido'; end if;
  if p_fecha_fundacion is null or p_fecha_fundacion > current_date or length(trim(coalesce(p_nombre, ''))) < 3 then
    raise exception 'Datos del equipo no válidos';
  end if;
  update public.equipos
  set iglesia_id = p_iglesia_id,
      nombre = trim(p_nombre),
      fecha_fundacion = p_fecha_fundacion,
      estado = p_estado,
      telefono = coalesce(nullif(trim(coalesce(p_telefono, '')), ''), nullif(trim(coalesce(v_telefono_iglesia, '')), ''), ''),
      email = nullif(lower(trim(coalesce(p_email, ''))), ''),
      observaciones = trim(coalesce(p_observaciones, '')),
      updated_at = now()
  where id = p_equipo_id;
  return p_equipo_id;
end $$;

-- ---------------------------------------------------------------------------
-- Castillistas: bloquea altas en equipos no operativos
-- ---------------------------------------------------------------------------

create or replace function public.cdr_crear_castillista(
  p_equipo_id uuid,
  p_cargo_codigo text,
  p_nombres text,
  p_apellidos text,
  p_fecha_nacimiento date,
  p_sexo public.sexo_castillista,
  p_telefono text,
  p_email text,
  p_departamento text,
  p_municipio text,
  p_direccion text,
  p_fecha_ingreso date
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_usuario public.usuarios%rowtype;
  v_cargo_id uuid;
  v_codigo text;
  v_siguiente integer;
  v_castillista_id uuid;
  v_lider_anterior uuid;
  v_sublider_anterior uuid;
begin
  select * into v_usuario from public.usuarios where id = auth.uid() and activo;
  if not found then raise exception 'Se requiere un perfil CDR activo'; end if;
  if v_usuario.rol not in ('admin_nacional', 'admin_regional', 'admin_zonal', 'lider_equipo')
     or not public.cdr_puede_ver_equipo(p_equipo_id) then raise exception 'No tienes permiso para agregar castillistas a este equipo'; end if;
  if exists (select 1 from public.equipos where id = p_equipo_id and estado not in ('activo', 'en_formacion')) then
    raise exception 'No se puede registrar castillistas en un equipo inactivo o suspendido.';
  end if;
  if not public.cdr_equipo_operativo(p_equipo_id) then
    raise exception 'No se puede registrar castillistas en un equipo cuya iglesia, zona o región está inactiva.';
  end if;
  if p_fecha_ingreso < p_fecha_nacimiento or p_fecha_ingreso > current_date then raise exception 'Fechas del castillista no válidas'; end if;
  select id into v_cargo_id from public.cargos where codigo = p_cargo_codigo and activo;
  if v_cargo_id is null then raise exception 'El cargo no existe o está inactivo'; end if;

  perform pg_advisory_xact_lock(hashtext('cdr-castillista-codigo'));
  select coalesce(max((regexp_match(c.codigo, '^CAS-([0-9]+)$'))[1]::integer), 0) + 1 into v_siguiente
  from public.castillistas c;
  v_codigo := 'CAS-' || lpad(v_siguiente::text, 4, '0');

  insert into public.castillistas (
    codigo, nombres, apellidos, fecha_nacimiento, sexo, telefono, email,
    departamento, municipio, direccion, fecha_ingreso, estado
  ) values (
    v_codigo, trim(p_nombres), trim(p_apellidos), p_fecha_nacimiento, p_sexo,
    trim(p_telefono), lower(trim(p_email)), trim(p_departamento), trim(p_municipio),
    trim(p_direccion), p_fecha_ingreso, 'activo'
  ) returning id into v_castillista_id;

  -- Demote the previous holder first so partial unique indexes remain valid.
  perform 1 from public.equipos where id = p_equipo_id for update;
  select lider_id, lider_secundario_id into v_lider_anterior, v_sublider_anterior
  from public.equipos where id = p_equipo_id;

  if p_cargo_codigo = 'lider' and v_lider_anterior is not null then
    update public.equipo_miembros em set cargo_id = (
      select c.id from public.cargos c where c.codigo =
        case when v_sublider_anterior is null then 'sublider' else 'integrante' end
    )
    where em.equipo_id = p_equipo_id and em.castillista_id = v_lider_anterior and em.fecha_salida is null;
  elsif p_cargo_codigo = 'sublider' and v_sublider_anterior is not null then
    update public.equipo_miembros em set cargo_id = (select c.id from public.cargos c where c.codigo = 'integrante')
    where em.equipo_id = p_equipo_id and em.castillista_id = v_sublider_anterior and em.fecha_salida is null;
  end if;

  insert into public.equipo_miembros (castillista_id, equipo_id, cargo_id, fecha_ingreso)
  values (v_castillista_id, p_equipo_id, v_cargo_id, p_fecha_ingreso);

  if p_cargo_codigo = 'lider' then
    update public.equipos set lider_id = v_castillista_id,
      lider_secundario_id = case when v_sublider_anterior is not null then v_sublider_anterior when v_lider_anterior is not null then v_lider_anterior else null end,
      updated_at = now()
    where id = p_equipo_id;
  elsif p_cargo_codigo = 'sublider' then
    update public.equipos set lider_secundario_id = v_castillista_id, updated_at = now() where id = p_equipo_id;
  end if;
  return v_castillista_id;
end $$;

-- ---------------------------------------------------------------------------
-- Actividades y envío de reportes: bloquean equipos no operativos
-- ---------------------------------------------------------------------------

create or replace function public.cdr_registrar_actividad(
  p_reporte_id uuid,
  p_categoria_id uuid,
  p_nombre text,
  p_descripcion text,
  p_fecha date,
  p_lugar text,
  p_participantes integer,
  p_responsable text
)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_reporte public.reportes%rowtype;
  v_usuario_nombre text;
  v_actividad_id uuid;
begin
  if auth.uid() is null then raise exception 'Se requiere sesión'; end if;
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found then raise exception 'El reporte no existe'; end if;
  if not public.cdr_puede_editar_equipo(v_reporte.equipo_id) then raise exception 'Sin permiso para este equipo'; end if;
  if not public.cdr_equipo_operativo(v_reporte.equipo_id) then
    raise exception 'No se pueden registrar actividades en un equipo no operativo (equipo, iglesia, zona o región inactiva).';
  end if;
  if p_fecha is null or p_fecha < v_reporte.fecha_apertura or p_fecha > v_reporte.fecha_limite then
    raise exception 'La fecha de actividad no corresponde al período del reporte';
  end if;
  if v_reporte.estado not in ('abierto', 'en_proceso', 'con_observaciones') then
    raise exception 'El reporte no admite cambios en su estado actual';
  end if;
  if not exists (select 1 from public.categorias_actividad c where c.id = p_categoria_id and c.activa) then
    raise exception 'La categoría no existe o está inactiva';
  end if;
  if length(trim(coalesce(p_nombre, ''))) < 3 or length(trim(coalesce(p_descripcion, ''))) < 10
     or length(trim(coalesce(p_lugar, ''))) < 3 or length(trim(coalesce(p_responsable, ''))) < 3
     or p_participantes not between 1 and 500 then
    raise exception 'La actividad tiene campos obligatorios no válidos';
  end if;
  select u.nombre into v_usuario_nombre from public.usuarios u where u.id = auth.uid();

  insert into public.actividades (
    equipo_id, periodo_id, reporte_id, categoria_id, nombre, descripcion,
    fecha, lugar, participantes, responsable_nombre
  ) values (
    v_reporte.equipo_id, v_reporte.periodo_id, v_reporte.id, p_categoria_id,
    trim(p_nombre), trim(p_descripcion), p_fecha, trim(p_lugar), p_participantes, trim(p_responsable)
  ) returning id into v_actividad_id;

  if v_reporte.estado = 'abierto' then
    update public.reportes set estado = 'en_proceso', updated_at = now() where id = v_reporte.id;
    insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
    values (v_reporte.id, 'en_proceso', coalesce(v_usuario_nombre, 'Usuario'), 'El equipo comenzó a registrar actividades.');
  end if;
  return v_actividad_id;
end $$;

create or replace function public.cdr_enviar_reporte(p_reporte_id uuid)
returns public.estado_reporte language plpgsql security definer
set search_path = pg_catalog, public
set row_security = off
as $$
declare
  v_reporte public.reportes%rowtype;
  v_rol public.rol_usuario;
  v_equipo_id uuid;
  v_estado public.estado_reporte;
  v_nombre text;
begin
  if auth.uid() is null then raise exception 'Se requiere sesión'; end if;
  select r.* into v_reporte from public.reportes r where r.id = p_reporte_id for update;
  if not found then raise exception 'El reporte no existe'; end if;
  select u.rol, u.equipo_id, u.nombre into v_rol, v_equipo_id, v_nombre
  from public.usuarios u where u.id = auth.uid() and u.activo;
  if v_rol is distinct from 'lider_equipo' or v_equipo_id is distinct from v_reporte.equipo_id then raise exception 'Solo el líder de ese equipo puede enviar el reporte'; end if;
  if not public.cdr_equipo_operativo(v_reporte.equipo_id) then
    raise exception 'No se puede enviar el reporte de un equipo no operativo (equipo, iglesia, zona o región inactiva).';
  end if;
  if v_reporte.estado not in ('abierto', 'en_proceso', 'con_observaciones') then raise exception 'El reporte no se puede enviar en su estado actual'; end if;
  if not exists (select 1 from public.actividades a where a.reporte_id = v_reporte.id) then
    raise exception 'Registra al menos una actividad antes de enviar';
  end if;

  v_estado := case when v_reporte.estado = 'con_observaciones' then 'reenviado'::public.estado_reporte else 'enviado'::public.estado_reporte end;
  update public.reportes set estado = v_estado, fecha_envio = now(), responsable_nombre = v_nombre, updated_at = now() where id = v_reporte.id;
  insert into public.reporte_historial (reporte_id, estado, usuario_nombre, comentario)
  values (v_reporte.id, v_estado, v_nombre, case when v_estado = 'reenviado' then 'Reporte corregido y reenviado para revisión.' else 'Reporte mensual enviado para revisión.' end);
  return v_estado;
end $$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke all on function public.cdr_motivo_equipo_no_operativo(uuid) from public, anon;
revoke all on function public.cdr_equipo_operativo(uuid) from public, anon;

revoke all on function public.cdr_crear_zona(uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) from public, anon;
revoke all on function public.cdr_actualizar_zona(uuid, uuid, text, text, text, text) from public, anon;
revoke all on function public.cdr_actualizar_iglesia(uuid, uuid, text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.cdr_actualizar_equipo(uuid, uuid, text, date, public.estado_equipo, text, text, text) from public, anon;
revoke all on function public.cdr_crear_castillista(uuid, text, text, text, date, public.sexo_castillista, text, text, text, text, text, date) from public, anon;
revoke all on function public.cdr_registrar_actividad(uuid, uuid, text, text, date, text, integer, text) from public, anon;
revoke all on function public.cdr_enviar_reporte(uuid) from public, anon;

grant execute on function public.cdr_crear_zona(uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_iglesia(uuid, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.cdr_crear_equipo(uuid, text, date, public.estado_equipo, text, text, text) to authenticated;
grant execute on function public.cdr_actualizar_zona(uuid, uuid, text, text, text, text) to authenticated;
grant execute on function public.cdr_actualizar_iglesia(uuid, uuid, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.cdr_actualizar_equipo(uuid, uuid, text, date, public.estado_equipo, text, text, text) to authenticated;
grant execute on function public.cdr_crear_castillista(uuid, text, text, text, date, public.sexo_castillista, text, text, text, text, text, date) to authenticated;
grant execute on function public.cdr_registrar_actividad(uuid, uuid, text, text, date, text, integer, text) to authenticated;
grant execute on function public.cdr_enviar_reporte(uuid) to authenticated;

