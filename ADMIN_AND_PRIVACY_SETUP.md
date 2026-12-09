# Secure account, admin and catalog setup

This website is a static GitHub Pages site. Supabase provides authentication and the database. The browser may contain only the Supabase project URL and public anon/publishable key; never put a password, service-role key, or other privileged secret in the repository.

## Important: secure your account

A password was shared in a chat. Treat it as exposed: change it immediately anywhere it is used, and do not reuse it. Do not add it to this repository or send it in a message. The website cannot safely use a password embedded in source code.

The account page at `auth.html` supports Supabase email/password sign-up and login. Supabase login uses the account email, not a username-only login. You can use `Mtanitech` as the account's display name, but it does not replace the email required to authenticate.

## Configure sign-in and administrator access

1. In Supabase, configure the project's email authentication settings and allowed redirect URLs for the GitHub Pages site.
2. Add the Supabase project URL and public anon/publishable key to `supabase-config.js`. Never use the service-role key.
3. Run `supabase/schema.sql` in the Supabase SQL Editor. For the activity history, service-job module and database audit triggers, also run `supabase/operations.sql` as described in `OPERATIONS_SETUP.md`.
4. Create your account through `auth.html`, then assign the trusted account the `admin` role in Supabase `app_metadata` using a trusted Supabase admin interface. Do not grant the role through browser-editable profile data. Sign out and back in after changing the role so the refreshed session has the updated role.
5. Sign in through the account page and open `admin.html`. The dashboard and database row-level security enforce administrator access. Do not rely on hiding an admin link as a security control.

## What the site records

- Supabase Authentication stores account records required for sign-in, subject to your Supabase project's retention and privacy settings.
- `supabase/operations.sql` adds a restricted activity log for database changes to products, orders and service jobs. It records the table, action, record ID, actor ID (when authenticated) and timestamp; it is not a recording of every page view, keystroke or visitor action.
- Orders are product enquiries, not payment records. The website does not process payments.
- Avoid collecting unnecessary personal information. Before adding broader visitor analytics or interaction tracking, publish a clear privacy notice, choose an appropriate retention period, and obtain any consent required for your users and location. Never log passwords, payment credentials, or full form contents as analytics.

## Mobile, products and admin features

The existing shared stylesheet includes responsive breakpoints and the store pages use an accessible menu button with an expanded state. The repository already contains `auth.html` for login/sign-up and `admin.html` for authorized product listing management. The admin form supports adding, editing, activating/deactivating and deleting catalog rows; the public goods page reads active rows from Supabase. These features require the Supabase setup above before they can manage live database records.

Only add genuine inventory with accurate descriptions, prices, stock, seller details and photos you own or have permission to publish. If you send the exact goods (name, category, price in TZS, description, seller, stock and authorized image URL), they can be prepared as real catalog listings. Do not represent example products or indicative prices as confirmed stock.
