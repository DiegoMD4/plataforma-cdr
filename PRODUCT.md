# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

El usuario principal es Diego, administrador nacional de Castillo del Rey Honduras. Según el perfil y los permisos descritos en el proyecto, coordina la plataforma a nivel nacional, gestiona usuarios y estructura, y supervisa reportes y evaluaciones. Otros usuarios confirmados son administradores regionales y zonales, líderes de equipo y supervisores nacionales; cada uno trabaja dentro del ámbito que le corresponde.

## Product Purpose

CDR Connect centraliza la gestión, el seguimiento y la evaluación de Castillo del Rey Honduras. Busca que la operación nacional y sus más de 100 equipos puedan organizar su estructura, registrar actividad, dar seguimiento a reportes mensuales y consultar resultados.

## Positioning

Conecta la jerarquía nacional, regional, zonal y de equipos con el ciclo mensual de reportes y evaluación A–E, de modo que la supervisión se realiza dentro de la misma plataforma y según el ámbito de cada perfil.

## Operating Context

La organización opera en Honduras y usa una jerarquía de nivel nacional, región, zona, iglesia, equipo CDR y castillistas. Los líderes registran actividades y reportes; los administradores y supervisores revisan y evalúan la información según sus permisos. La interfaz y el dominio usan español; las fechas se presentan para `America/Tegucigalpa`.

## Capabilities and Constraints

El proyecto usa Next.js App Router, React, TypeScript, Tailwind CSS y Supabase Auth/PostgreSQL. Incluye autenticación por correo y contraseña, registro con activación posterior, recuperación de contraseña, administración nacional de usuarios, estructura organizativa, equipos, castillistas, reportes, evaluaciones, ranking y dashboards. Las acciones y lecturas deben validar roles y ámbitos en servidor.

La carga real de fotografías, notificaciones, eventos nacionales, auditoría, exportaciones y publicación en producción quedan fuera de esta iteración. La metodología oficial de evaluación todavía no se ha entregado; la rúbrica existente es solo demostrativa. Los archivos y el contenido de demostración no representan registros personales reales.

## Brand Commitments

El nombre es CDR Connect. La identidad visual existente usa azul marino profundo y dorado, con superficies neutras y una interfaz SaaS limpia y adaptable a móviles. La aplicación ofrece tema claro y oscuro. El mismo SVG se usa como isotipo y favicon.

## Evidence on Hand

El repositorio contiene el código funcional, el esquema Supabase, la guía del proyecto `AGENTS.md` y fixtures de demostración deterministas con datos ficticios. No se ha proporcionado la rúbrica oficial de evaluación CDR.

## Product Principles

- Cada usuario solo consulta y modifica la información de su ámbito autorizado.
- Los datos e historiales de castillistas se conservan ante cambios de equipo.
- Los perfiles de usuario se dan de baja lógicamente y conservan su historial; por ahora no se borran físicamente.
- Las calificaciones publicadas conservan la versión de criterios con la que se calcularon.
- La plataforma distingue claramente entre reglas oficiales y contenido demostrativo.

## Accessibility & Inclusion

Los controles deben tener etiquetas asociadas, nombres accesibles, foco visible y contraste suficiente en ambos temas. Las pantallas deben adaptarse a móviles.
