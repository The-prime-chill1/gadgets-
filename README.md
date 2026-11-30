# CHILL GADGETS

A React and Supabase electronics storefront for CHILL TECH LTD. It uses Vite, TypeScript, plain CSS, React Router, TanStack Query, and Three.js.

## Start locally

Run `npm ci` and `npm run dev`. Copy `.env.example` to `.env` if needed, and set the existing project's URL and publishable key. Build with `npm run build`. The local-only Supabase seed contains labeled, generic demonstration items. Demo checkout is blocked in the database.

## Connect the live store

1. Authenticate the Supabase CLI with authority to manage project `jwekiekyohijjzuczuha`, run `supabase link --project-ref jwekiekyohijjzuczuha`, and apply the migration files with `supabase db push`. Keep the development seed local. The same numbered SQL files can be applied in order with the Supabase SQL Editor if CLI access is unavailable.
2. Keep email confirmation enabled. Set the live storefront URL under Supabase Auth URL Configuration and allow its `/login` and `/reset-password` redirects. Configure the store's transactional email provider for delivery.
3. Have the first administrator, `lamidiabdulhameedolawale21@gmail.com`, create an account and confirm its email. Copy the verified UUID from Authentication → Users. Review and run [the provisioning SQL](supabase/provision_admin.sql) in the SQL Editor. Repeat with the second operator's verified identity when needed. Both use the same admin role.
4. Sign in at `/login` and open `/admin`. Add approved business contact and policy details, the WhatsApp number, delivery zones, and authorized product imagery and inventory. Use manual delivery zones where rates are individually arranged. Clear any test inventory before accepting real orders.
5. Deploy with `npm run build` and serve `dist` via a static host with an SPA fallback. Vercel routing and the dynamic sitemap and robots handlers are included. Set `VITE_SITE_URL` to the public HTTPS origin at build time and in the serverless runtime. Set the two Supabase variables in both environments.
6. Place a test guest order, confirm the saved receipt and WhatsApp content, verify stock and tracking, and progress or cancel the order in Admin.

## Commerce and media

Checkout calls a PostgreSQL RPC through Supabase. The database calculates all prices and delivery, locks variants in UUID order, saves the receipt and order history, and reserves stock in the same transaction. Repeating a request ID returns the saved receipt. Cancellation restores stock and records a movement. Delivery marked as manual stays unpriced on the receipt. Tracking requires the random order reference and the buyer's phone and returns status history.

The storefront collects no online payment. Payment transaction and refund tables are available for a future provider. A future Paystack integration must initialize transactions server-side, validate webhook signatures and verified amount/currency/reference, and apply payment state idempotently. Configure public endpoint rate limits at the chosen gateway before exposing the site to traffic.

Upload approved JPEG, PNG, WebP or AVIF images and optimized GLB files in Admin. Product image URLs and models are optional. Use self-contained GLBs with the front facing +Z and materials named Body, Shell, Finish or Frame for colour overrides. Public catalogue assets go in the public store-media bucket. The homepage hero and category illustrations are original procedural renders. The hero is labeled as an iPhone-inspired concept.

The Supabase shadcn command was inspected with `--dry-run` and required a shadcn project configuration. This Vite SPA uses the Supabase browser client directly with PKCE, and keeps its plain-CSS architecture. Inter and Space Grotesk are self-hosted under the SIL Open Font License.
