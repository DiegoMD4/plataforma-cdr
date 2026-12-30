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
