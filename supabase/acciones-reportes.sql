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
