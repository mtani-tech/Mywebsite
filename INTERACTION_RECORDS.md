# Visitor records and privacy

The static website cannot maintain trustworthy interaction records alone. Browser storage can be cleared or fabricated. Supabase is used in this repository to keep account and interaction records securely.

## Recommended setup

1. Run `supabase/schema.sql`.
2. Run `supabase/operations.sql`.
3. Run `supabase/interaction-log.sql`.
4. Configure `supabase-config.js` with the project's public URL and anon/publishable key only.
5. Add the website origin to Supabase Authentication redirect settings.
6. Publish the website through GitHub Pages.

## Data policy

The interaction table intentionally excludes passwords, full form contents, payment data, IP addresses and fingerprints. It records an allowed action, page path, browser-session identifier, authenticated actor when available and a timestamp. A random session ID is not a permanent identity.

Configure a privacy notice and obtain consent where required. A 90-day cleanup function is included; schedule `select public.delete_old_interactions();` using a privileged scheduled job only. The Supabase dashboard, database policies and audit log should be restricted to the owner/admin account.
