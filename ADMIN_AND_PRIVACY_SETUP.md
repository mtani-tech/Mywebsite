# MTANI TECH setup

Run `supabase/schema.sql`, `supabase/operations.sql`, and `supabase/interaction-log.sql` in the Supabase SQL Editor. Configure only the Supabase project URL and public anon/publishable key in `supabase-config.js`; never commit a password or service-role key.

Create the owner account through `auth.html`. Supabase logins use email plus password. Assign the `admin` role to the trusted account in `app_metadata`, for example `{"role":"admin"}`, using a trusted Supabase admin interface. Sign out and in again after changing the role.

The admin page is for adding, editing, activating and deleting real, verified goods. The public goods page displays active database listings. Interaction records are privacy-minimized and retain 90 days when the cleanup function is scheduled.
