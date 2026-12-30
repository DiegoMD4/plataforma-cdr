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
