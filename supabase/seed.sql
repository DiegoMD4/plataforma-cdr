-- Catálogos de demostración alineados con el frontend.
-- Idempotente: puede ejecutarse varias veces sin duplicar filas.
-- La rúbrica y la escala incluidas son ilustrativas, NO OFICIALES.

insert into public.cargos (codigo, nombre, descripcion, activo, orden)
values
  ('lider', 'Líder', 'Liderazgo principal del equipo CDR.', true, 0),
  ('sublider', 'Sublíder', 'Apoya al líder y lo sustituye cuando corresponde.', true, 1),
  ('secretario', 'Secretario', 'Apoya el registro y organización del equipo.', true, 2),
  ('tesorero', 'Tesorero', 'Apoya el control de recursos del equipo.', true, 3),
  ('coordinador', 'Coordinador', 'Coordina actividades o áreas de servicio.', true, 4),
  ('integrante', 'Integrante', 'Miembro activo del equipo CDR.', true, 5),
  ('colaborador', 'Colaborador', 'Colabora con el equipo CDR.', true, 6)
on conflict (codigo) do update set
  nombre = excluded.nombre,
  descripcion = excluded.descripcion,
  activo = excluded.activo,
  orden = excluded.orden;

insert into public.categorias_actividad (codigo, nombre, descripcion, activa, orden)
values
  ('cat-reuniones', 'Reuniones', 'Reuniones y encuentros del equipo.', true, 0),
  ('cat-evangelismo', 'Evangelismo', 'Actividades de evangelización.', true, 1),
  ('cat-discipulado', 'Discipulado', 'Discipulado y acompañamiento.', true, 2),
  ('cat-formacion', 'Formación', 'Talleres y actividades formativas.', true, 3),
  ('cat-servicio', 'Servicio comunitario', 'Servicio a la comunidad.', true, 4),
  ('cat-especiales', 'Actividades especiales', 'Actividades especiales del equipo.', true, 5),
  ('cat-eventos', 'Eventos', 'Eventos locales o nacionales.', true, 6),
  ('cat-juveniles', 'Reuniones juveniles', 'Reuniones dirigidas a jóvenes.', true, 7),
  ('cat-recreativas', 'Actividades recreativas', 'Actividades recreativas del equipo.', true, 8),
  ('cat-otras', 'Otras actividades', 'Actividades que no corresponden a otra categoría.', true, 9)
on conflict (codigo) do update set
  nombre = excluded.nombre,
  descripcion = excluded.descripcion,
  activa = excluded.activa,
  orden = excluded.orden;

-- Últimos doce períodos: el actual queda abierto y los anteriores cerrados.
-- Usa la zona horaria del proyecto para que la transición mensual sea Honduras.
with periodo_actual as (
  select date_trunc('month', now() at time zone 'America/Tegucigalpa')::date as inicio
)
update public.periodos
set estado = 'cerrado'
where estado = 'abierto'
  and clave <> (select to_char(inicio, 'YYYY-MM') from periodo_actual);

with periodo_actual as (
  select date_trunc('month', now() at time zone 'America/Tegucigalpa')::date as inicio
)
insert into public.periodos (clave, nombre, anio, mes, fecha_apertura, fecha_limite, estado)
select
  to_char(m.inicio, 'YYYY-MM'),
  (case extract(month from m.inicio)::integer
    when 1 then 'Enero' when 2 then 'Febrero' when 3 then 'Marzo'
    when 4 then 'Abril' when 5 then 'Mayo' when 6 then 'Junio'
    when 7 then 'Julio' when 8 then 'Agosto' when 9 then 'Septiembre'
    when 10 then 'Octubre' when 11 then 'Noviembre' else 'Diciembre' end)
    || ' ' || extract(year from m.inicio)::integer::text,
  extract(year from m.inicio)::smallint,
  extract(month from m.inicio)::smallint,
  m.inicio,
  (m.inicio + interval '1 month' + interval '4 days')::date,
  case when m.inicio = a.inicio then 'abierto'::public.estado_periodo else 'cerrado'::public.estado_periodo end
from periodo_actual a
cross join lateral generate_series(a.inicio - interval '11 months', a.inicio, interval '1 month') g(inicio_ts)
cross join lateral (select g.inicio_ts::date as inicio) m
on conflict (clave) do update set
  nombre = excluded.nombre,
  anio = excluded.anio,
  mes = excluded.mes,
  fecha_apertura = excluded.fecha_apertura,
  fecha_limite = excluded.fecha_limite,
  estado = excluded.estado;

insert into public.plantillas_evaluacion (
  codigo, version, nombre, es_oficial, vigente_desde, vigente_hasta, activa
)
values (
  'rubrica-cdr-demo',
  'demo-v1',
  'Rúbrica demo ilustrativa (NO OFICIAL)',
  false,
  null,
  null,
  false
)
on conflict (codigo, version) do update set
  nombre = excluded.nombre,
  es_oficial = false,
  vigente_desde = excluded.vigente_desde,
  vigente_hasta = excluded.vigente_hasta,
  activa = false;

insert into public.criterios_evaluacion (plantilla_id, codigo, nombre, descripcion, ponderacion, orden)
select p.id, c.codigo, c.nombre, c.descripcion, c.ponderacion, c.orden
from public.plantillas_evaluacion p
cross join (values
  ('actividades', 'Actividades realizadas', 'Cumplimiento de las actividades planificadas en el mes.', 25.00::numeric, 0),
  ('reuniones', 'Reuniones y participación', 'Asistencia y participación de los castillistas.', 20.00::numeric, 1),
  ('evangelismo', 'Evangelismo y servicio', 'Acciones de evangelización y servicio comunitario.', 20.00::numeric, 2),
  ('formacion', 'Formación de castillistas', 'Discipulado, talleres y acompañamiento formativo.', 15.00::numeric, 3),
  ('evidencias', 'Evidencias fotográficas', 'Fotografías y respaldos de las actividades reportadas.', 10.00::numeric, 4),
  ('puntualidad', 'Entrega puntual del reporte', 'Envío del reporte dentro de la fecha límite.', 10.00::numeric, 5)
) as c(codigo, nombre, descripcion, ponderacion, orden)
where p.codigo = 'rubrica-cdr-demo' and p.version = 'demo-v1'
on conflict (plantilla_id, codigo) do update set
  nombre = excluded.nombre,
  descripcion = excluded.descripcion,
  ponderacion = excluded.ponderacion,
  orden = excluded.orden;

insert into public.rangos_calificacion (
  plantilla_id, letra, minimo, maximo, etiqueta, descripcion
)
select p.id, r.letra, r.minimo, r.maximo, r.etiqueta, r.descripcion
from public.plantillas_evaluacion p
cross join (values
  ('A', 90.00::numeric, 100.00::numeric, 'Excelente', 'Cumplimiento sobresaliente de los criterios.'),
  ('B', 80.00::numeric, 89.00::numeric, 'Muy bueno', 'Cumplimiento alto con oportunidades menores de mejora.'),
  ('C', 70.00::numeric, 79.00::numeric, 'Bueno', 'Cumplimiento adecuado con aspectos por fortalecer.'),
  ('D', 60.00::numeric, 69.00::numeric, 'En desarrollo', 'Cumplimiento parcial; requiere acompañamiento.'),
  ('E', 0.00::numeric, 59.00::numeric, 'Requiere apoyo', 'Cumplimiento bajo; necesita atención prioritaria.')
) as r(letra, minimo, maximo, etiqueta, descripcion)
where p.codigo = 'rubrica-cdr-demo' and p.version = 'demo-v1'
on conflict (plantilla_id, letra) do update set
  minimo = excluded.minimo,
  maximo = excluded.maximo,
  etiqueta = excluded.etiqueta,
  descripcion = excluded.descripcion;
