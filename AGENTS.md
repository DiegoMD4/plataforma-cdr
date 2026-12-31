# AGENTS.md — CDR Connect

Guía de trabajo para agentes de IA y desarrolladores que construyan **CDR Connect**, la plataforma nacional de gestión, seguimiento y evaluación de Castillo del Rey Honduras.

> Antes de cambiar código, lee este archivo completo. Si tomas una decisión nueva (técnica o funcional), actualiza este documento en el mismo cambio.

---

## 1. Qué es el proyecto

CDR Connect centraliza la operación de **Castillo del Rey Honduras** (más de 100 equipos CDR a nivel nacional): estructura organizativa, castillistas, actividades, evidencias, reportes mensuales, evaluación A–E, ranking y dashboards.

La especificación funcional nace de un documento maestro (chat de diseño del proyecto). Resumen de lo esencial:

- **Jerarquía organizativa configurable:** Nacional → Región → Zona → Iglesia → Equipo CDR → Castillistas.
- **Módulos previstos:** administración general, castillistas, actividades, evidencias fotográficas, evaluación mensual, supervisión y aprobación, dashboard nacional, notificaciones, eventos nacionales y auditoría.
- **Perfiles:** administrador nacional, administrador regional, administrador zonal, líder de equipo y supervisor nacional. Cada uno accede solo a su ámbito; la seguridad se valida en servidor, no solo ocultando opciones del menú.
- **Castillistas:** registro completo con cargos configurables e historial de pertenencia (traslados entre equipos/iglesias). Nunca se eliminan físicamente.
- **Reglas de negocio clave:**
  1. Código único por equipo; cada equipo pertenece a una iglesia; cada iglesia a una zona; cada zona a una región.
  2. Un equipo tiene un único reporte principal por período.
  3. Las evidencias se asocian a una actividad o sección del reporte.
  4. No se envían reportes con campos obligatorios pendientes.
  5. Las evaluaciones deben respetar los criterios oficiales vigentes.
  6. Una calificación publicada conserva su versión histórica (no cambia si luego se modifican las reglas).
  7. Los usuarios solo acceden a la información autorizada; los equipos inactivos conservan su historial.
  8. Estados del reporte: `abierto → en_proceso → enviado → en_revision → con_observaciones → reenviado → aprobado → cerrado`.
- **Evidencias:** en producción las fotos van a almacenamiento de objetos privado; la base de datos guarda solo metadatos (nombre original, nombre almacenado, ubicación, fecha, usuario, descripción, estado de validación).
- **Evaluación:** la metodología oficial (criterios, ponderaciones, preguntas y rangos A–E) **aún no ha sido entregada**. No inventar reglas definitivas ni presentar la rúbrica demo como oficial.

### Decisiones tomadas para este prototipo

| Tema | Decisión |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript estricto |
| Estilos | Tailwind CSS 4 |
| Backend | **No hay backend separado.** Lecturas con *server queries*, escrituras con *Server Actions* |
| Base de datos | Supabase PostgreSQL; esquema, RLS y RPC en `supabase/migrations/`, diagrama en `database.dbml` |
| Migraciones | Supabase CLI (`supabase` como dependencia de desarrollo) con migraciones en `supabase/migrations/` y `supabase/seed.sql`. La migración base `20260101000000_esquema_base.sql` consolida el esquema ya aplicado en la base remota y debe marcarse como aplicada, no volver a ejecutarse. Los cambios nuevos se crean con `npx supabase migration new` y se aplican con `npx supabase db push --remote`; no se editan migraciones ya aplicadas ni se ejecuta esquema a mano en el SQL Editor. Procedimiento en `supabase/README.md`. |
| Autenticación | Supabase Auth con email/contraseña, sesión SSR en cookies y perfil/ámbito en `usuarios` |
| Registro | Alta pública crea perfil inactivo sin rol; al asignarle rol/ámbito el administrador nacional activa la cuenta automáticamente. La validación del registro solo rechaza correos de cuentas activas; si el correo pertenece a una cuenta inactiva o eliminada lógicamente, se conserva su perfil histórico y se libera su identidad Auth cambiando el correo anterior a una dirección `.invalid`. |
| Gestión de usuarios | Solo el administrador nacional asigna rol/ámbito, activa cuentas o las marca como eliminadas lógicamente. La baja lógica es reversible mediante la reactivación; por ahora no existe borrado físico de usuarios. La reactivación falla si el correo ya pertenece a otra cuenta o identidad. |
| Interfaz de usuarios | La gestión usa tabla con botones de icono (editar y eliminar) por fila. Al tocar una fila o el icono de editar se abre el modal para rol/ámbito; si la cuenta está inactiva o eliminada lógicamente, el mismo formulario permite reactivarla con el rol y ámbito elegidos. La eliminación lógica se confirma en un diálogo aparte; el modal de edición no contiene acciones de eliminación. Al abrir, el modal recupera del servidor los datos actuales del usuario; al guardar, el formulario conserva los valores elegidos en lugar de restablecerse a los anteriores. La columna de estado de la tabla no muestra encabezado y solo muestra una pill roja cuando la cuenta está desactivada; las cuentas activas o pendientes no muestran pill. En formularios con dos botones de envío, solo el botón presionado muestra el estado de carga y ambos quedan bloqueados mientras se procesa la acción. |
| Recuperación de contraseña | Supabase Auth envía el enlace por correo a `/auth/callback`; el cambio requiere sesión temporal de recuperación y confirmación de la contraseña nueva. `NEXT_PUBLIC_SITE_URL` define el origen de retorno. |
| Evaluación | Motor configurable con **rúbrica demo ilustrativa** (`RUBRICA_DEMO`), marcada como tal en la UI |
| Identidad visual | Azul marino profundo + dorado, superficies neutras, estilo SaaS limpio y mobile-first |
| Limpieza de interfaz | Quitar etiquetas decorativas sobre títulos, íconos repetidos junto a texto y animaciones de entrada; conservar los íconos que funcionan como controles o expresan un estado real. |
| Tema | Tema claro/oscuro seleccionable; preferencia local guardada en el navegador |
| Isotipo y favicon | Usar el mismo SVG (`src/app/icon.svg`) como favicon e isotipo en login y navegación autenticada |
| Idioma | Interfaz y dominio en español; términos técnicos del framework en inglés |
| Zona horaria | `America/Tegucigalpa`, fechas en `es-HN` |
| Indicadores de conexión | No mostrar avisos de conexión a Supabase en navegación ni etiquetas de seguridad redundantes en el acceso |
| Avisos del dashboard | No mostrar banners persistentes de demostración o rúbrica en el dashboard |
| Detalle de equipo | Mantener la información y la tabla de integrantes apiladas hasta el breakpoint `xl` para evitar columnas angostas junto a la barra lateral |
| Datos del equipo | La lista de información general usa una sola columna; la columna del nombre en la tabla de integrantes conserva ancho suficiente para texto legible |
| Filtros y paginado de usuarios | La gestión de usuarios filtra por búsqueda (nombre o correo), rol y estado mediante parámetros GET (`q`, `rol`, `estado`) y pagina de 10 en 10 (`pagina`). El recuento muestra el total filtrado y el rango visible; las tarjetas superiores conservan los totales globales. |
| Paginado de listados | Los listados que pueden crecer muestran 10 filas por página. Los enlaces de paginación conservan filtros y otros parámetros GET activos. |
| Skeletons de carga | El skeleton de `/equipos` reproduce su cabecera, tarjeta de filtros, contador y tabla; vive en un grupo de ruta (`equipos/(lista)`) para no aplicarse al detalle ni al alta. El de `/equipos/nuevo` reproduce migas, aviso informativo y tarjeta del formulario. El de `/estructura` reproduce la cabecera con sus acciones y el árbol anidado de región, zona, iglesia y equipo. El skeleton genérico de `(app)/loading.tsx` corresponde al dashboard. |
| Skills de interfaz | `unslop-ui` e `impeccable` se instalan únicamente en el proyecto, en `.opencode/skills/unslop-ui` y `.opencode/skills/impeccable`, para revisar y mejorar las pantallas sin afectar la configuración global. |
| Login móvil | En pantallas pequeñas, el formulario comienza cerca de la cabecera en lugar de centrarse con un hueco amplio; los campos usan texto de 16 px y los enlaces y el botón ofrecen áreas táctiles de al menos 44 px. El diseño de escritorio conserva su composición actual. |
| Login | Composición en dos paneles: identidad y mensaje institucional sin ilustración de fondo; formulario con texto de apoyo y enlaces de recuperación y registro separados. |
| Gestión de estructura | Solo `admin_nacional` crea, edita y activa/desactiva regiones, zonas e iglesias; `admin_nacional`, `admin_regional` y `admin_zonal` editan equipos y cambian su estado dentro de su ámbito. No existe borrado físico ni cascada automática: desactivar un padre conserva el estado de sus hijos. No se permite crear ni reasignar hijos bajo un padre inactivo; los registros existentes conservan su relación. |
| Interfaz de estructura | `/estructura` muestra todas las ramas, incluidas las vacías e inactivas, con badges de estado y el enlace «Administrar estructura» para `admin_nacional`. El árbol usa paneles anidados por nivel (región → zona → iglesia → equipo) con líneas conectoras, pills de estado, responsable y resumen, íconos por nivel e íconos de colapsar/expandir en región y zona (abiertas al inicio); conserva las tarjetas de totales y no atenúa las ramas inactivas. Los metadatos de cada tarjeta usan el mismo formato de texto plano (`código · ubicación · Responsable`) sin prefijos ni íconos inline; solo iglesia y equipo conservan el recuadro con el ícono del nivel. El resumen de la región se muestra a la derecha, debajo del control de colapso. `/estructura/configurar` agrupa la creación y las tablas de regiones, zonas, iglesias y equipos con búsqueda y paginado de 10 filas por sección. En esas tablas la columna de estado no muestra encabezado y solo aparece una pill roja con punto cuando el registro está inactivo (regiones, zonas e iglesias inactivas; equipos inactivos o suspendidos); los equipos en formación no muestran pill roja. |
| Selección de estructura | Los selectores de creación y asignación (nueva zona/iglesia, nuevo equipo, nuevo castillista y ámbito de usuarios) solo ofrecen registros operativos: regiones, zonas e iglesias activas con toda su cadena activa, y equipos activos o en formación con iglesia, zona y región activas; los equipos inactivos o suspendidos no son seleccionables. En edición se conserva el valor actual no seleccionable marcado con su estado o motivo. Los filtros de `/equipos`, `/castillistas`, `/reportes` y `/ranking` mantienen todos los registros con el estado entre paréntesis. La regla vive en `src/lib/seleccion.ts` (`motivoNoOperativo`, `esEquipoOperativo`) y se valida también en `validarAmbito` (usuarios), en las acciones con `src/server/estructura-operativa.ts` y en las RPC de la migración base de Supabase; el botón «Nuevo castillista» del detalle de equipo se oculta si el equipo no es operativo. |
| Creación de estructura | Los formularios de nueva región, zona e iglesia son despegables independientes en pila vertical, cerrados al inicio y con campos controlados. Al guardar correctamente no recargan la página: el despegable permanece abierto, limpia sus campos, muestra confirmación y el registro nuevo aparece de inmediato en los selectores dependientes y, tras `router.refresh()`, en las tablas. |
| Búsqueda y filas en gestión de estructura | En `/estructura/configurar`, pulsar una fila de regiones, zonas, iglesias o equipos abre su modal de edición; los botones de estado y edición de la fila detienen la propagación del clic. Los buscadores son componentes cliente que actualizan su parámetro GET con debounce mediante `router.replace` y `scroll: false`, sin recargar ni subir el scroll. La paginación conserva los filtros y tampoco desplaza la vista al inicio. |
| Patrón de tablas de listado | Los listados principales y secundarios usan fila clickeable e iconos de acción en la columna «Acciones»: `Eye` para ver, `Pencil` para editar y `Power`/`PowerOff` para activar/desactivar. Las columnas de estado de vigencia (equipos, castillistas, estructura y usuarios) no muestran encabezado y solo pintan una pill roja cuando el registro está inactivo o suspendido; los estados de flujo (reportes, evaluaciones, ranking sin calificación, dashboard e historial de reportes) conservan sus badges y encabezado. |
| Estado de castillistas | Desactivar o reactivar un castillista solo cambia `castillistas.estado` y conserva sus membresías e historial. Se realiza con la RPC `cdr_cambiar_estado_castillista`; pueden hacerlo administradores nacionales, regionales y zonales y líderes de equipo dentro de su ámbito; el supervisor nacional solo consulta. No se elimina físicamente ningún castillista. |
| Estado efectivo de estructura | Desactivar una región, zona o iglesia no cambia el estado de sus hijos (no hay cascada), pero los descendientes bajo un ancestro inactivo quedan no operativos. Un registro está operativo solo si él mismo y todos sus ancestros están activos (equipos: `activo` o `en_formacion` + iglesia, zona y región activas). Se bloquea crear o reasignar hijos bajo cualquier ancestro inactivo (al editar solo se valida si cambia el padre), crear castillistas, registrar actividades y enviar reportes en equipos no operativos, tanto en UI como en servidor y RPC. No se bloquean: el cambio de estado propio de hijos o castillistas, la revisión/observación/evaluación/publicación de reportes existentes ni la consulta de dashboard/ranking (métricas por estado propio). Los diálogos de desactivación informan cuántos descendientes activos quedarán sin operar sin cambiar su estado. El motivo se calcula en `src/lib/seleccion.ts` y `src/server/estructura-operativa.ts`, y en SQL con las RPC y helpers de la migración base de Supabase. |

### Fuera de alcance en esta iteración

Subida real de fotografías, notificaciones, eventos nacionales, auditoría, exportaciones a Excel/PDF y publicación en producción. Las consultas y mutaciones de los módulos se migran por etapas; los archivos continúan mockeados.

---

## 2. Stack y comandos

- Next.js `16.5.x` (App Router, Turbopack), React `19.3.x`, TypeScript `5.x`
- Tailwind CSS `4.3.x`, ESLint `10.x` (`eslint-config-next`)
- `zod` para validación de formularios/acciones
- Supabase JS con `@supabase/ssr` para clientes de navegador, servidor y renovación de sesión en `src/proxy.ts` (versiones fijadas compatibles con Node 20)
- Supabase CLI como dependencia de desarrollo para migraciones y base local
- `lucide-react` para iconografía
- Gráficas: componentes SVG propios en `src/components/charts` (sin librería externa)

```bash
npm run dev          # servidor de desarrollo en http://localhost:3000
npm run build        # build de producción
npm run start        # servir el build
npm run lint         # ESLint
npx tsc --noEmit     # verificación de tipos
npx supabase migration new nombre        # nueva migración
npx supabase db push --remote            # aplicar migraciones pendientes en remoto
```

Antes de cada commit: `npm run lint`, `npx tsc --noEmit` y `npm run build` deben pasar.

---

## 3. Estructura de carpetas

```txt
src/
  app/
    layout.tsx                 # layout raíz (fuente, metadata, idioma es)
    page.tsx                   # redirige a /dashboard o /login
    login/page.tsx             # acceso Supabase Auth por correo/contraseña
    (app)/
      layout.tsx               # requiere sesión; renderiza AppShell
      dashboard/page.tsx
      estructura/page.tsx
      equipos/page.tsx
      equipos/nuevo/page.tsx
      equipos/[id]/page.tsx
      castillistas/page.tsx
      castillistas/nuevo/page.tsx
      castillistas/[id]/page.tsx
      reportes/page.tsx
      reportes/[id]/page.tsx
      evaluaciones/page.tsx
      evaluaciones/[id]/page.tsx
      ranking/page.tsx
      usuarios/page.tsx            # gestión nacional de perfiles, roles, ámbitos y bajas
    not-found.tsx
    error.tsx
  components/
    layout/                    # AppShell (sidebar + topbar + drawer móvil)
    ui/                        # Card, Badge, PageHeader, StatCard, EmptyState, etc.
    charts/                    # BarChart, DonutChart, TrendChart (SVG)
    equipos/ castillistas/ reportes/ ...  # componentes de cada módulo
  lib/
    dominio.ts                 # tipos del dominio
    evaluacion.ts              # rúbrica demo, cálculo de puntaje y calificación
    etiquetas.ts               # etiquetas legibles de estados, roles y cargos
    formato.ts                 # fechas es-HN, números, porcentajes, iniciales
  server/
    data/
      seed.ts                  # fixture histórico demo (no usado por queries activas)
      store.ts                 # store demo histórico (no usar en acciones/queries activas)
    auth.ts                    # sesión Supabase Auth y carga del perfil (server-only)
    authz.ts                   # reglas de alcance y permisos
    estructura-operativa.ts    # motivo de no operatividad por cadena de ancestros (server-only)
    queries/                   # funciones de lectura (server-only)
      dashboard.ts, organizacion.ts, equipos.ts, castillistas.ts,
      reportes.ts, evaluaciones.ts, ranking.ts
    actions/                   # Server Actions
      auth.ts, equipos.ts, castillistas.ts, reportes.ts, evaluaciones.ts
```

Reglas de dependencia:

- `src/app/**` (Server Components) llama a `queries` y pasa datos a componentes de presentación.
- `src/server/**` nunca se importa desde componentes `"use client"`.
- `src/lib/evaluacion.ts` es puro y puede importarse en cliente y servidor (el formulario de evaluación lo usa para la vista previa del puntaje).
- Los componentes cliente se marcan con `"use client"` solo cuando necesitan estado, eventos o `useActionState`.

---

## 4. Convenciones de código

- **TypeScript estricto.** Sin `any` innecesarios. Tipos del dominio en `src/lib/dominio.ts`.
- **Imports** con alias `@/` (por ejemplo `@/server/queries/equipos`).
- **Nombres:** dominio, funciones y variables en español (`listarEquipos`, `calcularPuntajeTotal`); tipos y componentes en PascalCase (`Equipo`, `PageHeader`); archivos de rutas en minúsculas.
- **Server queries:** funciones `async` en `src/server/queries/*`, con `import "server-only"` en los módulos de datos. Reciben `sesion` explícitamente y filtran por ámbito y rol.
- **Server Actions:** archivos con `"use server"` al inicio. Toda acción debe:
  1. Obtener la sesión con `requerirSesion()`.
  2. Validar la entrada con Zod (`safeParse`).
  3. Verificar permisos y ámbito con `src/server/authz.ts` antes de mutar.
  4. Devolver un estado tipado `{ ok: true, ... } | { ok: false, message, errors? }` o redirigir en éxito.
  5. Revalidar las rutas afectadas con `revalidatePath`.
- **Formularios:** `useActionState` + componente cliente `ActionForm` para errores y estado pendiente. Los filtros de listados usan formularios GET con `searchParams`.
- **Next 16:** `params` y `searchParams` son `Promise`; `cookies()` es asíncrono. `redirect`/`notFound` de `next/navigation`.
- **Estilos:** utilidades Tailwind y tokens definidos en `src/app/globals.css` (`navy-*`, `gold-*`, `surface`, etc.). No usar colores hex sueltos en componentes salvo necesidad.
- **Navegación:** la palabra del enlace activo del menú lateral usa texto dorado y un resplandor horizontal centrado, limitado al ancho de esa palabra.
- **Tema oscuro:** las clases CSS propias de formularios (`campo-etiqueta`, `campo-ayuda`, etc.) deben definir colores legibles para ambos temas en `src/app/globals.css`.
- **Hover en tema oscuro:** los estados hover de utilidades de fondo y texto deben tener reglas oscuras explícitas en `src/app/globals.css` para conservar contraste.
- **Botones:** las variantes compartidas deben tener estilos explícitos de tema oscuro; el botón principal debe diferenciarse claramente de la superficie que lo contiene.
- **Accesibilidad:** `aria-label` en botones icono, foco visible, contraste suficiente, etiquetas asociadas a inputs.
- **Fechas:** guardar ISO (`YYYY-MM-DD` o ISO con offset `-06:00`). Formatear siempre con helpers de `src/lib/formato.ts` (`es-HN`, `America/Tegucigalpa`). Nunca usar `new Date("YYYY-MM-DD")` para mostrar (evita desfase por UTC).
- **Supabase:** claves públicas en `.env.local` (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; se admite `NEXT_PUBLIC_SUPABASE_ANON_KEY` legado). Nunca poner `service_role`/secret keys en el navegador ni guardar secretos en el repositorio.
- El registro público usa `SUPABASE_SECRET_KEY` (o `SUPABASE_SERVICE_ROLE_KEY` legado) solo en servidor para crear identidades Auth, validar cuentas activas y liberar correos de perfiles inactivos o eliminados lógicamente. Nunca exponerla al cliente.
- La gestión de usuarios usa la clave Admin solo en servidor y únicamente realiza bajas lógicas; no hay borrado físico de usuarios en esta iteración.
- Los enlaces de recuperación usan `NEXT_PUBLIC_SITE_URL` y requieren permitir `/auth/callback` en Supabase Auth → URL Configuration.
- **Archivos:** la carga y persistencia de evidencias sigue simulada hasta seleccionar Supabase Storage o Cloudflare R2. No guardar archivos reales en la base de datos.
- **Sin datos personales reales.** Todos los nombres, teléfonos y correos del seed son ficticios.

---

## 5. Datos demo

`src/server/data/seed.ts` conserva un fixture de demostración histórico, determinista (PRNG con semilla fija), con:

- 5 regiones, 10 zonas, 18 iglesias, 24 equipos CDR y ~260 castillistas con cargos e historial de traslados.
- Períodos mensuales de enero a diciembre de 2026; diciembre es el período abierto actual (fecha de referencia: 22 de diciembre de 2026).
- Reportes para cada equipo/período. Enero–noviembre cerrados y con evaluación publicada; diciembre con todos los estados del flujo para poder demostrar la supervisión.
- Actividades y evidencias (metadatos; las miniaturas son placeholders visuales).
- 5 usuarios demo, uno por perfil:
  - `admin_nacional` — acceso total
  - `admin_regional` — Región Norte
  - `admin_zonal` — Zona San Pedro Sula
  - `lider_equipo` — Equipo Nazaret
  - `supervisor_nacional` — consulta nacional y supervisión de evaluaciones

Las queries y acciones activas ya no cargan ni escriben el store demo. `src/server/data/store.ts` se conserva solo como fixture legado para referencia durante la migración y no debe reintroducirse en rutas activas.

El esquema de Supabase se documenta en `database.dbml` y se versiona en `supabase/migrations/`. La migración base `supabase/migrations/20260101000000_esquema_base.sql` consolida el esquema, RLS, RPC transaccionales y funciones vigentes (incluido el estado efectivo de la estructura); en la base remota ya estaba aplicado todo su contenido, por lo que debe marcarse como aplicada con `migration repair` y no volver a ejecutarse. Los cambios SQL posteriores van en migraciones nuevas creadas con `npx supabase migration new` y aplicadas con `npx supabase db push --remote`; no se editan migraciones ya aplicadas ni se ejecuta esquema a mano en el SQL Editor. `supabase/seed.sql` carga períodos, catálogos y la rúbrica demo no oficial (en `db reset` local); `supabase/crear-admin-inicial.sql` es un paso manual para el primer administrador. El detalle del flujo está en `supabase/README.md`. Las cargas de archivos permanecen simuladas. La autenticación usa Supabase Auth y `usuarios.id` corresponde a `auth.users.id`.

Reglas reflejadas por el frontend actual en `database.dbml`:

- Región → zona → iglesia → equipo; cada nivel inferior tiene un solo padre. Los códigos de región, zona, iglesia y equipo son únicos; el nombre del equipo no se repite dentro de una iglesia (sin distinguir mayúsculas).
- Un perfil de usuario tiene un rol y un ámbito opcional por región, zona o equipo. Administradores regionales/zonal y líderes deben tener el ámbito que corresponda a su rol; el administrador y supervisor nacional no lo necesitan.
- El catálogo de cargos contiene líder, sublíder, secretario, tesorero, coordinador, integrante y colaborador. Un castillista conserva sus registros y su historial de membresía; la membresía abierta indica pertenencia actual. En un equipo solo puede haber un líder y un sublíder activos.
- Solo hay un período abierto a la vez. Cada equipo tiene un solo reporte por período. El reporte requiere al menos una actividad completa para enviarse; actividades, estado y observaciones forman parte del reporte y su historial conserva cada cambio de estado.
- Cada evidencia pertenece a un reporte y puede vincularse además a una actividad. En producción guarda metadatos y una ruta privada de Storage, no el archivo ni una URL pública.
- El flujo es `abierto → en_proceso → enviado → en_revision → con_observaciones → reenviado → en_revision → aprobado → cerrado`. Un reporte puede ser evaluado más de una vez tras reenviarse; solo puede tener una evaluación publicada. El puntaje publicado conserva la versión y la fotografía de criterios/rangos aplicada.
- El perfil del usuario del frontend incluye nombre, correo, rol, título, descripción y ámbito. Acciones y lecturas aplican permisos por ámbito; en Supabase esas reglas también deberán expresarse en políticas RLS y funciones seguras.
- El acceso usa Supabase Auth con correo/contraseña; el perfil debe existir y estar activo en `usuarios`. Las lecturas de organización, equipos, castillistas, reportes, evaluaciones, dashboard y ranking consultan Supabase. Se persisten la creación y gestión de la estructura, la creación y edición de equipos, y la creación de castillistas; alta de actividades y transiciones de reportes; registro y publicación de evaluaciones. La edición general de castillistas y la gestión CRUD de evidencias, notificaciones, eventos y auditoría no están implementadas; las cargas de archivos siguen simuladas.
- Regiones, zonas, iglesias y equipos no se eliminan físicamente: se activan o desactivan. Desactivar un padre no cambia automáticamente el estado de sus hijos, y no se permite crear ni reasignar un hijo a un padre inactivo. Solo `admin_nacional` gestiona regiones, zonas e iglesias; los administradores nacional, regional y zonal editan equipos y cambian su estado dentro de su ámbito.
- El registro crea perfiles `usuarios` inactivos con `rol` nulo y sin ámbito. El correo es único entre perfiles activos y la validación de registro solo considera cuentas activas; para reutilizar el correo de una cuenta inactiva o eliminada lógicamente, se conserva su perfil histórico y se desvincula el correo de su identidad Supabase Auth.
- La administración de usuarios solo está disponible para `admin_nacional`. Los perfiles pueden tener rol/ámbito asignados, activarse o marcarse como eliminados lógicamente; no se borran físicamente en esta iteración.

---

## 6. Motor de evaluación (demo)

- `RUBRICA_DEMO` en `src/lib/evaluacion.ts`: 6 criterios con ponderaciones ilustrativas (25, 20, 20, 15, 10, 10) tomadas del ejemplo del documento maestro. **No es la rúbrica oficial.**
- Escala demo: A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, E < 60.
- Puntaje total = suma de `puntaje (0–100) × ponderación / 100`, redondeado.
- Al registrar una evaluación se guarda una «fotografía»: criterios, ponderaciones, puntajes, total, letra y `versionCriterios`. Cambios futuros de rúbrica no alteran evaluaciones ya guardadas.
- Flujo: el líder envía el reporte → revisor inicia revisión → registra evaluación (estado `aprobada`, reporte `aprobado`) → publica calificación (evaluación `publicada`, reporte `cerrado`). El ranking solo muestra evaluaciones `publicada`.

---

## 7. Permisos y alcance (`src/server/authz.ts`)

| Capacidad | Nacional | Supervisor | Regional | Zonal | Líder |
| --- | --- | --- | --- | --- | --- |
| Gestionar usuarios | Sí | No | No | No | No |
| Gestionar regiones, zonas e iglesias (crear, editar, activar/desactivar) | Sí | No | No | No | No |
| Ver todo su ámbito | Sí | Sí | Su región | Su zona | Su equipo |
| Crear/editar equipos y castillistas | Sí | No | Su región | Su zona | Castillistas de su equipo |
| Editar equipos y cambiar su estado | Sí | No | Su región | Su zona | No |
| Registrar actividades | Sí | No | Sí | Sí | Su equipo (reporte editable) |
| Enviar reporte | No | No | No | No | Su equipo |
| Iniciar revisión / observar / evaluar / publicar | Sí | Sí | Su región | Su zona | No |

Cualquier restricción debe aplicarse también en las acciones, no solo en la UI.

---

## 8. Pendientes y hoja de ruta

1. **Formato oficial de evaluación CDR** (criterios, preguntas, ponderaciones, rangos y reglas de evidencias). Reemplazar `RUBRICA_DEMO` y versionar plantillas.
2. **Base de datos:** PostgreSQL (Supabase/Neon) con Prisma o Drizzle; migrar el store en memoria; añadir transacciones, restricciones únicas (equipo+período) e índices.
3. **Autenticación real** por correo/contraseña o enlace mágico, con sesiones seguras y recuperación de acceso.
4. **Almacenamiento privado de evidencias** (S3/Supabase Storage) con URLs firmadas, validación de tipo/tamaño y límites por configuración.
5. **Auditoría** de cambios (usuario, acción, módulo, registro, valor anterior/nuevo, fecha).
6. **Notificaciones** internas y por correo; evaluar WhatsApp más adelante.
7. **Eventos nacionales**, inscripciones y control de asistencia.
8. **Exportaciones** a Excel/PDF/CSV y reportes descargables.
9. **Publicación** (Vercel u otro hosting) con dominio, SSL, backups y monitoreo.

---

## 9. Git

- Rama principal: `main`. Remoto: `https://github.com/DiegoMD4/plataforma-cdr.git`.
- Commits con formato Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`).
- No subir `.env*`, `node_modules`, `.next` ni archivos con credenciales.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
