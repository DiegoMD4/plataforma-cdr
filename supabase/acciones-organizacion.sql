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
