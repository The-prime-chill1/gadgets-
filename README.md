# CHILL GADGETS

A React and Supabase electronics storefront for CHILL TECH LTD. It uses Vite, TypeScript, plain CSS, React Router, TanStack Query, and Three.js.

## Start locally

Run `npm ci` and `npm run dev`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in a local `.env` file. Build with `npm run build`.

## Connect the live store

1. Apply the store's private Supabase migrations with the project owner's CLI or SQL Editor access. The store operator keeps the migration and provisioning files locally.
2. In Supabase **Authentication → URL Configuration**, set **Site URL** to `https://gadgets-chilltechltd.vercel.app` and add `https://gadgets-chilltechltd.vercel.app/reset-password` under **Redirect URLs**. Keep public signups disabled and email confirmation enabled.
3. Invite approved staff in Authentication → Users. After they verify their email, assign their store admin roles using the private provisioning script. Staff can set a password with **Forgot password?** at `/login`.
4. Sign in at `/login` and open `/admin`. Add approved business contact and policy details, the WhatsApp number, delivery zones, and authorized product imagery and inventory. Use manual delivery zones where rates are individually arranged. Clear any test inventory before accepting real orders.
5. Deploy with `npm run build` and serve `dist` via a static host with an SPA fallback. The build generates `sitemap.xml` and `robots.txt` for the live Vercel domain. Set `VITE_SITE_URL` only when using a different canonical origin. Rebuild after adding published products to refresh the sitemap.
6. Place a test guest order, confirm the saved receipt and WhatsApp content, verify stock and tracking, and progress or cancel the order in Admin.

### Supabase email links

In **Authentication → Email Templates**, paste [`templates/supabase-reset-password.html`](templates/supabase-reset-password.html) into **Reset password** and [`templates/supabase-invite-user.html`](templates/supabase-invite-user.html) into **Invite user**. These templates send staff directly to the password form, even in a different browser. The store verifies the one-time token only when the new password is submitted, so opening or prefetching the form does not consume it.

Save the templates and request a fresh email. If a mail app strips the reset link, enter the six-digit code printed in the same message at `/reset-password`. Using the link or code consumes the same one-time credential. Previously sent emails retain their original contents; links from the default PKCE template need the browser that requested them. Disable click tracking in your transactional email provider for these messages.

### Search and social previews

The Vite build emits route-specific HTML metadata for the main pages and published catalogue, along with `sitemap.xml` and `robots.txt`. The Vercel routes serve that metadata before the storefront JavaScript runs. Rebuild after changing published product titles or adding products. Keep `VITE_SITE_URL` set to the canonical storefront origin if the domain changes.

Glacier is the storewide share card. The production JPEGs are in `public/images/social`: `glacier-og.jpg` is 1200 × 630 and `glacier-x.jpg` is 1200 × 600. To regenerate them, run `python scripts/render-glacier.py` with Pillow and the Segoe UI Bold font installed. `GLACIER_FONT_DIR` overrides the Windows font directory.

## Commerce and media

Checkout calls a PostgreSQL RPC through Supabase. The database calculates all prices and delivery, locks variants in UUID order, saves the receipt and order history, and reserves stock in the same transaction. Repeating a request ID returns the saved receipt. Cancellation restores stock and records a movement. Delivery marked as manual stays unpriced on the receipt. Tracking requires the random order reference and the buyer's phone and returns status history.

The storefront collects no online payment. Payment transaction and refund tables are available for a future provider. A future Paystack integration must initialize transactions server-side, validate webhook signatures and verified amount/currency/reference, and apply payment state idempotently. Configure public endpoint rate limits at the chosen gateway before exposing the site to traffic.

In Admin → Orders → New order, select in-stock SKUs and enter the customer's delivery information. After saving, use Order photos to add attachments to the order. This flow reserves inventory with the same database checks as storefront checkout. Order photos are kept in a private storage bucket.

For admin cleanup, apply `supabase/migrations/20261201214124_admin_delete_order.sql` before deploying the new controls. Cancel an unpaid test order first so inventory is restored, then remove its private photo attachments and delete the order. Orders with payment history cannot be deleted. Customers are grouped by checkout email; deleting a customer removes all associated orders only if every order qualifies. It does not delete login accounts.

New orders can email verified administrators through the private Supabase notification migration. Configure the Resend API key and sender address in Supabase Vault. The notification job runs separately from checkout.

Upload approved JPEG, PNG, WebP or AVIF images and optimized GLB files in Admin. Product image URLs and models are optional. Use self-contained GLBs with the front facing +Z and materials named Body, Shell, Finish or Frame for colour overrides. Public catalogue assets go in the public store-media bucket. The homepage animates the supplied iPhone reference images and labels the iPhone 18 Pro Max design as an independent concept.

The Supabase React Router library block is installed through the shadcn registry in `components.json`. Its cookie-based helpers in `src/lib/client.ts` and `src/lib/server.ts` support a server-rendered React Router setup. The Vite storefront uses `src/lib/supabase.ts` with PKCE and browser storage for its client-side sessions. Inter, Instrument Sans and Space Grotesk are self-hosted under the SIL Open Font License.
