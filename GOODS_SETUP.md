# Goods database and catalog setup

The website is static on GitHub Pages and uses Supabase/PostgreSQL for persistent goods data. Products are rows in one `public.products` table; adding a good creates a new row, not a separate database. Never put a database password or Supabase service-role key in browser code.

## Setup

1. Open the Supabase project intended for this website and go to **SQL Editor**.
2. If the `products` table has not been created, run `supabase/schema.sql` first. Then run `supabase/goods.sql` to apply the goods/accessories fields, indexes, public active-listing access, and admin-only write policies.
3. For the activity history, service-job module and database audit triggers already added to this repository, run `supabase/operations.sql` after the marketplace schema.
4. In `supabase-config.js`, enter the Supabase **Project URL** and **publishable/anon key**. These are intended for browser use when row-level security is correctly configured. Never use a service-role key here.
5. Assign your own trusted account the `admin` role in Supabase `app_metadata`, using a trusted Supabase admin interface. Do not store an admin password in website source code. Sign out and back in after the role is set.
6. Use **Manage listings** at `admin.html` to add or edit products and accessories. The protected dashboard writes each listing to `public.products`.
7. After the `main` branch deploys via GitHub Pages, view the live database catalog at `https://mtani-tech.github.io/Mywebsite/goods.html`.

## What the goods catalog does

- Reads active goods from the database, with search and category filters.
- Displays saved description, seller, price and stock, and provides a WhatsApp enquiry link.
- Only admins can add/edit/delete goods; visitors can read active listings.
- Database connection details are not present in the repository. You must configure the Supabase project values before live database access works.
