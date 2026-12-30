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
