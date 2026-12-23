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
| Base de datos | **Pospuesta.** Datos demo en memoria hasta conectar PostgreSQL/Supabase/Prisma/Drizzle |
| Autenticación | Simulada con cookie httpOnly y selector de perfil demo |
| Evaluación | Motor configurable con **rúbrica demo ilustrativa** (`RUBRICA_DEMO`), marcada como tal en la UI |
| Identidad visual | Azul marino profundo + dorado, superficies neutras, estilo SaaS limpio y mobile-first |
| Isotipo y favicon | Escudo azul marino con corona dorada y una “C” blanca, en SVG (`src/app/icon.svg`) |
| Idioma | Interfaz y dominio en español; términos técnicos del framework en inglés |
| Zona horaria | `America/Tegucigalpa`, fechas en `es-HN` |

### Fuera de alcance en esta iteración (MVP frontend)

Base de datos real, autenticación real, subida real de fotografías, notificaciones, eventos nacionales, auditoría, exportaciones a Excel/PDF y publicación en producción.

---

## 2. Stack y comandos

- Next.js `16.5.x` (App Router, Turbopack), React `19.3.x`, TypeScript `5.x`
- Tailwind CSS `4.3.x`, ESLint `10.x` (`eslint-config-next`)
- `zod` para validación de formularios/acciones
- `lucide-react` para iconografía
- Gráficas: componentes SVG propios en `src/components/charts` (sin librería externa)

```bash
npm run dev          # servidor de desarrollo en http://localhost:3000
npm run build        # build de producción
npm run start        # servir el build
npm run lint         # ESLint
npx tsc --noEmit     # verificación de tipos
```

Antes de cada commit: `npm run lint`, `npx tsc --noEmit` y `npm run build` deben pasar.

---

## 3. Estructura de carpetas

```txt
src/
  app/
    layout.tsx                 # layout raíz (fuente, metadata, idioma es)
    page.tsx                   # redirige a /dashboard o /login
    login/page.tsx             # acceso demo con perfiles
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
      seed.ts                  # generación determinista de datos demo
      store.ts                 # store en memoria (globalThis) — reemplazable por BD
    auth.ts                    # sesión demo en cookie (server-only)
    authz.ts                   # reglas de alcance y permisos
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
- **Accesibilidad:** `aria-label` en botones icono, foco visible, contraste suficiente, etiquetas asociadas a inputs.
- **Fechas:** guardar ISO (`YYYY-MM-DD` o ISO con offset `-06:00`). Formatear siempre con helpers de `src/lib/formato.ts` (`es-HN`, `America/Tegucigalpa`). Nunca usar `new Date("YYYY-MM-DD")` para mostrar (evita desfase por UTC).
- **Sin datos personales reales.** Todos los nombres, teléfonos y correos del seed son ficticios.

---

## 5. Datos demo

`src/server/data/seed.ts` genera de forma **determinista** (PRNG con semilla fija) un conjunto representativo:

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

`src/server/data/store.ts` guarda el estado en un singleton de `globalThis`. **Los cambios hechos en el prototipo viven en memoria y se reinician al reiniciar el servidor.** La UI lo indica con el distintivo «Entorno de demostración».

Al conectar la base de datos, sustituir el store por consultas reales manteniendo las firmas de `queries/*` y `actions/*`. Correspondencia orientativa con las tablas del documento maestro: `CDR_REGIONES`, `CDR_ZONAS`, `CDR_IGLESIAS`, `CDR_EQUIPOS`, `CDR_EQUIPO_HISTORIAL`, `CDR_CASTILLISTAS`, `CDR_EQUIPO_MIEMBROS`, `CDR_CARGOS`, `CDR_USUARIOS`, `CDR_ROLES`, `CDR_PERIODOS`, `CDR_CATEGORIAS_ACTIVIDAD`, `CDR_ACTIVIDADES`, `CDR_EVIDENCIAS`, `CDR_REPORTES`, `CDR_REPORTE_HISTORIAL`, `CDR_EVALUACIONES`, `CDR_EVALUACION_DETALLE`, `CDR_NOTIFICACIONES`, `CDR_EVENTOS`, `CDR_AUDITORIA`.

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
| Ver todo su ámbito | Sí | Sí | Su región | Su zona | Su equipo |
| Crear/editar equipos y castillistas | Sí | No | Su región | Su zona | Castillistas de su equipo |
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
