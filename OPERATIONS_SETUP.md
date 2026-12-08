# Operations dashboard setup

The site is hosted as static pages on GitHub Pages. The operations dashboard uses the project's existing Supabase database (rather than a database hosted by C++); GitHub Pages cannot run a C++ server process. The existing `admin.html` dashboard continues to manage marketplace listings and orders. The new `operations.html` page adds accessory stock overview, service-job tracking, and a database-generated activity history.

## Enable the database features

1. Open the Supabase project connected to this website and choose **SQL Editor**.
2. Run `supabase/schema.sql` if the marketplace schema has not already been applied.
3. Run `supabase/operations.sql`. This creates `service_jobs`, the protected activity log, row-level security policies, and database triggers that record changes to products, orders, and service jobs.
4. In Supabase **Project Settings → API**, copy the project URL and the public anon/publishable key into `supabase-config.js`. Never put a service-role key or account password in website files.
5. Create or use the site owner's Supabase account. In **Authentication → Users**, assign the `admin` role in that user's `app_metadata` (not user-editable `user_metadata`), for example with a trusted Supabase server-side admin tool:

   ```json
   { "role": "admin" }
   ```

   Do not expose a service-role key in the browser or commit it to this repository. Sign in again after changing the role so the refreshed access token includes the role.
6. Publish the repository's `main` branch through GitHub Pages, then visit `/Mywebsite/operations.html` and sign in as the admin.

## Data and access notes

- Accessory stock is read from existing `products` rows in the Accessories category; use **Manage listings** to add the accessory first, then update its quantity in Operations.
- Service jobs and activity history are accessible only to authenticated admins by Supabase row-level security. Activity entries are written by database triggers and are read-only from the browser.
- The activity log stores the table, action, record ID, actor ID and timestamp, not job notes or customer contact details. Protect access to the Supabase project and follow applicable privacy and retention requirements.
- Orders on this website are enquiries, not verified paid transactions. Do not treat a browser-submitted price or stock quantity as payment confirmation.
- If you want a C++ backend later, it can connect to Supabase or another database server-side. Do not connect a public static page directly to a database using privileged credentials.
