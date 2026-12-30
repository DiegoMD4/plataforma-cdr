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
