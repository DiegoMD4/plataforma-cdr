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
