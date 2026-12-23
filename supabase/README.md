# Supabase local setup

1. Create `.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Run `schema.sql` from the Supabase SQL Editor to create the tables and types (if not already done).
3. Create the first account in Supabase Dashboard → Authentication → Users. Set the email and password there; do not paste the password into the repository or chat.
4. In `crear-admin-inicial.sql`, replace the name and email markers with that account's details and run the file from the SQL Editor. It creates the initial `admin_nacional` app profile.
5. Run `rls.sql` from the SQL Editor. It enables row level security and allows authenticated, in-scope reads.
6. Run `acciones-reportes.sql`, `acciones-organizacion.sql` and `acciones-estructura.sql` to create the transactional RPCs used by the Server Actions.
7. Run `seed.sql` to add catalogs, the illustrative non-official rubric, and the current open period plus the last eleven closed periods.
8. Sign in at `/login` using the created account, then use **Estructura → Configurar jerarquía** to create regions, zones and churches.

`schema.sql` is the base schema and was run separately. `database.dbml` is only for diagramming and must not be executed as SQL.

The `.env.local` values stay local and must never be committed. File uploads remain mocked pending the Storage vs R2 decision.
