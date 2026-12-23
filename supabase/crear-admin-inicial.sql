-- Alta inicial del perfil administrador nacional.
-- Primero crea el usuario en Supabase Authentication (correo/contraseña),
-- reemplaza ambos valores y ejecuta este archivo desde el SQL Editor.
do $$
declare
  v_correo text := 'REEMPLAZAR_CON_TU_CORREO';
  v_nombre text := 'REEMPLAZAR_CON_TU_NOMBRE';
  v_usuario_id uuid;
begin
  if v_correo like 'REEMPLAZAR_%' or v_nombre like 'REEMPLAZAR_%' then
    raise exception 'Completa correo y nombre antes de ejecutar este script';
  end if;

  select id into v_usuario_id
  from auth.users
  where lower(email) = lower(v_correo)
  limit 1;

  if v_usuario_id is null then
    raise exception 'No existe un usuario Auth con el correo indicado. Créalo primero en Authentication > Users.';
  end if;

  insert into public.usuarios (id, nombre, email, rol, titulo, descripcion)
  values (
    v_usuario_id,
    v_nombre,
    v_correo,
    'admin_nacional',
    'Administrador nacional',
    'Administra la plataforma CDR Connect a nivel nacional.'
  )
  on conflict (id) do update set
    nombre = excluded.nombre,
    email = excluded.email,
    rol = 'admin_nacional',
    titulo = excluded.titulo,
    descripcion = excluded.descripcion,
    activo = true,
    updated_at = now();
end $$;
