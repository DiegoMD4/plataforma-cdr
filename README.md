# CDR Connect

**Plataforma Nacional de Gestión, Administración, Seguimiento y Evaluación de Castillo del Rey Honduras.**

Prototipo funcional del MVP construido con Next.js (App Router), Server Components, Server Actions y Server Queries. En esta etapa no hay backend separado ni base de datos: los datos son de demostración y viven en memoria.

## Módulos incluidos en el MVP

- Acceso demo con perfiles y alcance organizativo (nacional, regional, zonal, líder de equipo, supervisor nacional).
- Dashboard con indicadores, equipos por región, distribución de calificaciones, evolución mensual, ranking y reportes pendientes.
- Estructura organizativa: regiones, zonas, iglesias y equipos.
- Gestión de equipos CDR y castillistas con historial de pertenencia.
- Reportes mensuales con flujo de estados, actividades, evidencias (metadatos) y observaciones.
- Evaluaciones con rúbrica demo configurable y ranking por período y ámbito.

> **Nota:** la rúbrica de evaluación incluida es ilustrativa. Los criterios y ponderaciones oficiales de Castillo del Rey Honduras están pendientes de definición.

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Inicio rápido

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) y elige uno de los perfiles demo en la pantalla de acceso.

## Scripts

```bash
npm run dev          # desarrollo
npm run build        # build de producción
npm run start        # servir el build
npm run lint         # ESLint
npx tsc --noEmit     # tipos
```

## Documentación

La guía de arquitectura, convenciones, reglas de negocio y pendientes está en [`AGENTS.md`](./AGENTS.md).

## Estructura

```txt
src/
  app/           rutas y páginas (App Router)
  components/    UI, layout, gráficas y componentes por módulo
  lib/           dominio, evaluación, formato y etiquetas
  server/        datos demo, sesión, permisos, queries y actions
```
