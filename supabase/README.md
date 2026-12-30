# Supabase local setup

1. Create `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Run `schema.sql` from the Supabase SQL Editor to create the tables and types (if not already done).
3. Create the first account in Supabase Dashboard → Authentication → Users. Set the email and password there; do not paste the password into the repository or chat.
4. In `crear-admin-inicial.sql`, replace the name and email markers with that account's details and run the file from the SQL Editor. It creates the initial `admin_nacional` app profile.
5. Run `rls.sql` from the SQL Editor. It enables row level security and allows authenticated, in-scope reads.
6. Run `acciones-reportes.sql`, `acciones-organizacion.sql`, `acciones-estructura.sql`, `gestion-estructura.sql` and `gestion-castillistas.sql` to create the transactional RPCs used by the Server Actions.
7. Run `seed.sql` to add catalogs, the illustrative non-official rubric, and the current open period plus the last eleven closed periods.
8. Sign in at `/login` using the created account, then use **Estructura → Administrar estructura** to create and manage regions, zones, churches and teams.

## Public registration

1. Apply `registro-usuarios.sql` to an existing database (new databases get the same changes from `schema.sql`).
2. Set `SUPABASE_SECRET_KEY` on the server only (or the legacy `SUPABASE_SERVICE_ROLE_KEY`). Never prefix it with `NEXT_PUBLIC_` or expose it in client code.
3. New registrations at `/registro` create an inactive profile without a role. A national administrator must assign its role and matching scope, then activate it before sign-in is allowed.
4. Registration only rejects emails belonging to active accounts. If an inactive or logically deleted profile already used the requested email, registration keeps that profile for history and changes only the old Supabase Auth identity's email to an `.invalid` address. It does not reactivate that account. A new Auth identity and pending profile are created for the submitted email.
5. Supabase Auth stores the password hash; the application never writes the password to `usuarios`.

## User administration

Apply `gestion-usuarios.sql` after `registro-usuarios.sql` on an existing database. The **Usuarios** module is available only to `admin_nacional`. It assigns role and scope, activates accounts, and marks accounts as logically deleted. Logical deletion can be reversed by reactivating the account; physical deletion is not offered for now. If the old email has already been reused, reactivation is rejected because Supabase Auth cannot attach it to two identities. Existing inactive profiles with an assigned role are migrated as logically deleted; pending profiles without a role remain pending. The schema keeps event history safe with the user reference set to null if a profile is ever removed.

## Structure management

Apply `gestion-estructura.sql` after `acciones-estructura.sql` (and the other action files) on an existing database. It adds RPCs to edit and activate/deactivate regions, zones, churches and teams, and replaces the creation RPCs so they reject inactive parents. Records are never physically deleted, and deactivating a parent does not cascade to its children. Only `admin_nacional` manages regions, zones and churches; national, regional and zonal administrators can edit teams and change their status within their scope.

## Castillista status

Apply `gestion-castillistas.sql` after `rls.sql` and `acciones-organizacion.sql` on an existing database. It adds `cdr_cambiar_estado_castillista`, which only changes `castillistas.estado` and keeps memberships and history intact. National, regional and zonal administrators and team leaders can activate/deactivate castillistas within their scope; the national supervisor remains read-only. Records are never physically deleted.

## Password recovery

1. Set `NEXT_PUBLIC_SITE_URL` to the app's origin (for local development, `http://localhost:3000`).
2. In Supabase Authentication → URL Configuration, add `<site-origin>/auth/callback` to **Redirect URLs** and set the Site URL to the same app origin.
3. Configure an SMTP provider in Supabase Auth for reliable delivery. The app uses `/recuperar-contrasena`, `/auth/callback`, and `/restablecer-contrasena`.
4. The recovery request always shows a generic response. The email link creates a short-lived Supabase session, and the user must confirm the new password before it is saved.

`schema.sql` is the base schema and was run separately. `database.dbml` is only for diagramming and must not be executed as SQL.

The `.env.local` values stay local and must never be committed. File uploads remain mocked pending the Storage vs R2 decision.
