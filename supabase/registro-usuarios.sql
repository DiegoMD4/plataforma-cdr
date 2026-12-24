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
