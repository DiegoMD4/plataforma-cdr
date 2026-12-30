# Supabase y migraciones

El esquema, RLS y las RPC de CDR Connect se versionan con las migraciones de Supabase CLI. La fuente de verdad es `supabase/migrations/`; no aplicar cambios de esquema directamente desde el SQL Editor.

## Archivos

- `supabase/migrations/20260101000000_esquema_base.sql`: esquema completo, RLS, RPC y funciones vigentes al adoptar migraciones. No editar.
- `supabase/seed.sql`: catálogos, períodos y rúbrica demo no oficial. Se carga automáticamente en `db reset` local; no forma parte de las migraciones.
- `supabase/crear-admin-inicial.sql`: paso manual único para crear el perfil del primer administrador nacional. No es una migración.
- `supabase/config.jsonc`: configuración del proyecto Supabase local.
- `database.dbml`: solo diagrama; no ejecutar como SQL.

## Adoptar migraciones en el proyecto remoto existente (una sola vez)

La base remota ya tiene aplicado todo el contenido de la migración base. **No** hay que ejecutarla de nuevo: solo registrarla como aplicada.

```bash
npx supabase login
npx supabase link --project-ref bzfnkscvkpxaivofbwvg
npx supabase migration repair --status applied --remote 20260101000000
npx supabase migration list --remote
```

Si la CLI pide la contraseña de la base de datos, está en Supabase Dashboard → Project Settings → Database. No guardar esa contraseña en el repositorio.

Al terminar, `20260101000000` debe aparecer tanto en la columna local como en la remota. Desde ahí, `db push` solo intentará aplicar migraciones nuevas.

## Cambios futuros

1. Crear la migración:
   ```bash
   npx supabase migration new nombre_descriptivo
   ```
2. Escribir el SQL en el archivo nuevo y actualizar el código de la aplicación.
3. Probar en local (requiere Docker):
   ```bash
   npx supabase start
   npx supabase db reset
   ```
   `db reset` aplica todas las migraciones en orden y luego `seed.sql`.
4. Revisar qué se aplicará en remoto:
   ```bash
   npx supabase db push --dry-run --remote
   ```
5. Aplicar en remoto:
   ```bash
   npx supabase db push --remote
   ```

Reglas:

- No editar una migración ya aplicada; los cambios nuevos van en otra migración.
- No ejecutar migraciones a mano en el SQL Editor: así no quedan registradas en `supabase_migrations.schema_migrations`.
- Si se confirma que una migración ya se ejecutó manualmente, reparar el historial con `migration repair --status applied --remote <version>` en lugar de volver a ejecutarla.

## Base local desde cero

```bash
npx supabase start
npx supabase db reset
```

Esto crea las tablas, RLS y RPC desde `supabase/migrations/` y carga `supabase/seed.sql`.

## Primer administrador

1. Crear la cuenta en Supabase Dashboard → Authentication → Users con correo y contraseña. No pegar la contraseña en el repositorio ni en el chat.
2. En `crear-admin-inicial.sql`, reemplazar los marcadores de nombre y correo y ejecutarlo en el SQL Editor. Crea el perfil `admin_nacional` inicial.
3. Configurar `.env.local` con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

## Registro público

- El alta pública crea perfiles inactivos sin rol. Un administrador nacional asigna rol y ámbito, y luego activa la cuenta antes de permitir el acceso.
- El registro solo rechaza correos de cuentas activas. Si el correo pertenece a un perfil inactivo o eliminado lógicamente, se conserva ese perfil y se libera su identidad Auth cambiando el correo anterior a una dirección `.invalid`.
- `SUPABASE_SECRET_KEY` (o `SUPABASE_SERVICE_ROLE_KEY` legado) se usa solo en servidor para crear identidades Auth, validar cuentas activas y liberar correos. Nunca debe llevar prefijo `NEXT_PUBLIC_`.
- Supabase Auth guarda el hash de la contraseña; la aplicación nunca escribe contraseñas en `usuarios`.

## Administración de usuarios

El módulo **Usuarios** está disponible solo para `admin_nacional`. Asigna rol y ámbito, activa cuentas y marca cuentas como eliminadas lógicamente. La baja lógica es reversible mediante reactivación; no hay borrado físico por ahora. Si el correo antiguo ya fue reutilizado, la reactivación se rechaza porque Supabase Auth no puede asociarlo a dos identidades. Los perfiles inactivos con rol del modelo anterior se migraron como eliminados lógicamente; los perfiles pendientes sin rol siguen pendientes. El historial de eventos se conserva con la referencia al usuario en `null` si un perfil llegara a eliminarse.

## Gestión de estructura

Los registros nunca se eliminan físicamente: se activan o desactivan. Desactivar un padre no cambia el estado de sus hijos; los descendientes bajo un ancestro inactivo quedan no operativos y se bloquean nuevas altas, reasignaciones, castillistas, actividades y envíos en esa rama. Solo `admin_nacional` gestiona regiones, zonas e iglesias; administradores nacional, regional y zonal editan equipos y cambian su estado dentro de su ámbito. Las reglas viven en la migración base y en `src/server/estructura-operativa.ts`.

## Estado de castillistas

`cdr_cambiar_estado_castillista` solo cambia `castillistas.estado` y conserva membresías e historial. Pueden usarla administradores nacionales, regionales y zonales y líderes de equipo dentro de su ámbito; el supervisor nacional solo consulta. No se elimina físicamente ningún castillista.

## Recuperación de contraseña

1. Definir `NEXT_PUBLIC_SITE_URL` con el origen de la aplicación (en desarrollo local, `http://localhost:3000`).
2. En Supabase Authentication → URL Configuration, agregar `<origen>/auth/callback` a **Redirect URLs** y fijar el Site URL con el mismo origen.
3. Configurar un proveedor SMTP en Supabase Auth para la entrega confiable del correo. La aplicación usa `/recuperar-contrasena`, `/auth/callback` y `/restablecer-contrasena`.
4. La solicitud de recuperación siempre muestra una respuesta genérica. El enlace crea una sesión temporal y el usuario debe confirmar la nueva contraseña antes de guardarla.

Los valores de `.env.local` son locales y nunca deben subirse al repositorio. La carga de archivos sigue simulada mientras se decide entre Supabase Storage y Cloudflare R2.
