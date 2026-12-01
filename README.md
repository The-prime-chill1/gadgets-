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

In **Authentication → Email Templates**, use the following link targets to let recipients open the password form in any browser. The store verifies the link when they submit the new password. If you use Supabase's default recovery template, request and open the reset email in the same browser. Configure transactional email delivery for staff inboxes.

- For **Invite user**, use `{{ .SiteURL }}/reset-password#token_hash={{ .TokenHash }}&type=invite`.
- For **Reset password**, use `{{ .SiteURL }}/reset-password#token_hash={{ .TokenHash }}&type=recovery`.

Request a fresh email after updating the settings. Previously sent links retain their original destination.

## Commerce and media

Checkout calls a PostgreSQL RPC through Supabase. The database calculates all prices and delivery, locks variants in UUID order, saves the receipt and order history, and reserves stock in the same transaction. Repeating a request ID returns the saved receipt. Cancellation restores stock and records a movement. Delivery marked as manual stays unpriced on the receipt. Tracking requires the random order reference and the buyer's phone and returns status history.

The storefront collects no online payment. Payment transaction and refund tables are available for a future provider. A future Paystack integration must initialize transactions server-side, validate webhook signatures and verified amount/currency/reference, and apply payment state idempotently. Configure public endpoint rate limits at the chosen gateway before exposing the site to traffic.

In Admin → Orders → New order, select in-stock SKUs and enter the customer's delivery information. After saving, use Order photos to add attachments to the order. This flow reserves inventory with the same database checks as storefront checkout. Order photos are kept in a private storage bucket.

New orders can email verified administrators through the private Supabase notification migration. Configure the Resend API key and sender address in Supabase Vault. The notification job runs separately from checkout.

Upload approved JPEG, PNG, WebP or AVIF images and optimized GLB files in Admin. Product image URLs and models are optional. Use self-contained GLBs with the front facing +Z and materials named Body, Shell, Finish or Frame for colour overrides. Public catalogue assets go in the public store-media bucket. The homepage animates the supplied iPhone reference images and labels the iPhone 18 Pro Max design as an independent concept.

The Supabase React Router library block is installed through the shadcn registry in `components.json`. Its cookie-based helpers in `src/lib/client.ts` and `src/lib/server.ts` support a server-rendered React Router setup. The Vite storefront uses `src/lib/supabase.ts` with PKCE and browser storage for its client-side sessions. Inter, Instrument Sans and Space Grotesk are self-hosted under the SIL Open Font License.
