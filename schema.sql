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
