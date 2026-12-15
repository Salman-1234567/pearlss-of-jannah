# PEARL PURSE — GitHub + Vercel Storefront

A premium dark-theme handbag storefront with a secure admin dashboard. **GitHub is the only persistent database and image store. Vercel hosts the site and runs the server-side API routes.** There is no external database, Firebase, Supabase, paid CMS, or cloud storage service.

Orders are prepared as pre-filled WhatsApp messages. No payment gateway is connected; payment is Cash on Delivery and every order is confirmed manually by the store admin.

## What is included

- **Public storefront**: dark charcoal/black theme, warm ivory type, champagne-gold accents, responsive desktop/tablet/mobile layouts.
- **Catalog**: category filters, search, best sellers, new arrivals, product cards with sale/original prices, automatic discount percentage, wishlist, badges, hover arrows, image zoom and `/product/` links.
- **Product detail**: image gallery, regular/sale price, discount, description, stock availability, quantity picker, Add to Cart, Buy Now and direct WhatsApp order link.
- **Cart**: drawer on the homepage and shared React cart on other public pages, thumbnails, quantity controls, remove, localStorage persistence, subtotal, shipping and grand total.
- **WhatsApp checkout**: validated customer/address form, server-side product and price verification, unique order reference, exact pre-filled WhatsApp template, `https://wa.me/` URL, and no claim that a message was sent or the order was confirmed automatically.
- **Admin**: HTTP-only signed session cookie, scrypt password hashes, protected pages and APIs, no registration, logout, dark login with show/hide password and loading/error states.
- **Dashboard**: total products, active products, total orders, pending WhatsApp orders, confirmed orders, confirmed revenue and recent orders.
- **Management**: products, categories, orders, customers, homepage, banners, media library, website settings, SEO settings, WhatsApp settings, subscribers and password change.
- **Persistence**: JSON documents in `data/`, images in `public/uploads/{products,categories,banners,site}`, all committed through the GitHub Contents API.

## Architecture

- **Framework:** Next.js 16 App Router, React 19, server-side API routes.
- **Public homepage:** `app/page.js` injects content from `data/homepage.json`, `data/settings.json` and `data/products.json` into the static shell; `public/app.js` handles filtering, wishlist and cart interactions.
- **React public pages:** product detail and checkout share `CartProvider`, `PublicShell` and `FloatingWhatsApp`.
- **Theme:** `public/dark.css` is scoped by `html.public-theme`; the admin uses `app/admin/admin.css`. The two themes are isolated.
- **Pricing:** `regularPrice` and `salePrice` are the source of truth. Legacy `price`/`originalPrice` fields are kept in sync; discount percentage is calculated server-side and in the UI.
- **Order lifecycle:** a WhatsApp checkout order is created as a draft with status `Awaiting WhatsApp Confirmation`. Stock is deducted only when an admin changes it to `Confirmed` for the first time and restored if that confirmed order is later `Cancelled`.
- **Deploy strategy:** every data/image commit message includes `[skip ci]`, so catalog, media and order changes do not trigger needless Vercel builds. Pages are dynamic and read GitHub at request time.

## Local development

```powershell
cd C:\Users\hp\Desktop\poj
npm install
npm run dev
```

Open:

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin/login

The git-ignored `.env.local` contains the local admin email, password hash and session secret. Changing credentials or env vars requires a restart. Without GitHub variables the app reads and writes local JSON/image files; with GitHub variables it uses the repository.

For a production-style local run:

```powershell
npm run build
npm start
```

Generate a new password hash:

```powershell
node scripts/hash-password.js "your-new-password"
```

Precedence for the admin password is `ADMIN_PASSWORD_HASH` → `settings.json` → `adminPasswordHash` → no password. Never put a plain password in source or commit credentials to GitHub.

## Required environment variables

Set these in Vercel (Project → Settings → Environment Variables) and in `.env.local` for local GitHub mode:

```env
ADMIN_EMAIL=admin@pearlpurse.com
ADMIN_PASSWORD_HASH=scrypt:<salt>:<hash>
SESSION_SECRET=<long-random-secret>
GITHUB_TOKEN=<fine-grained-personal-access-token>
GITHUB_OWNER=<your-github-username>
GITHUB_REPO=<repository-name>
GITHUB_BRANCH=main
```

Optional for local production-style runs:

```env
VERCEL=0
```

On Vercel the session cookie uses `secure: true`. Locally it is non-secure so `http://localhost:3000` login works. The GitHub token is used only in server-side API routes and is never sent to the browser.

### GitHub token permissions

Use a fine-grained personal access token with **Contents: Read and write** for the target repository. The token must be able to create and update files on the selected branch.

## WhatsApp setup

1. Log in to the admin and open **WhatsApp Settings**.
2. Enter the business WhatsApp number with country code, for example `919876543210`.
3. Review the order template. Placeholders are:
   `{ORDER_ID}`, `{CUSTOMER_NAME}`, `{MOBILE_NUMBER}`, `{WHATSAPP_NUMBER}`, `{HOUSE_NUMBER}`, `{STREET}`, `{AREA}`, `{CITY}`, `{STATE}`, `{PINCODE}`, `{LANDMARK}`, `{PRODUCT_LIST}`, `{SUBTOTAL}`, `{SHIPPING}`, `{TOTAL}`.
4. Edit the enquiry message used by the floating button. `{PRODUCT_NAME}` and `{PRODUCT_URL}` are available.
5. Choose whether the floating button appears, its position and its label. It is hidden in the admin area.
6. Save. Public pages read the saved settings immediately.

The preview in admin uses sample data. The real checkout message is regenerated on the server from verified product IDs, quantities and prices. Opening WhatsApp does **not** send the message; the customer must press send. The order stays `Awaiting WhatsApp Confirmation` until an admin confirms it manually.

## Admin workflow

- **Products:** add/edit/delete, multiple images, media-library picker and direct optimized upload, SKU, stock, regular/sale price, category, badge, visibility, Bestseller/New Arrival flags, display order and SEO fields.
- **Orders:** full address, contact, items, totals, payment status, WhatsApp contact link, copy details, history and status updates. Only confirmed statuses count toward revenue.
- **Media Library:** upload, WebP optimization with JPEG fallback, preview, search, copy `/uploads/...` path and safe delete with reference checks.
- **Homepage Manager:** hero, categories, best sellers, new arrivals, banners, about/story, promo, benefits, newsletter, footer and social links.
- **Website/SEO settings:** contact details, shipping thresholds/policies, policies, metadata and social links.
- **Change Password:** writes a scrypt hash to GitHub unless `ADMIN_PASSWORD_HASH` is set in the environment.

## Vercel deployment

1. Create a GitHub repository and push this project without `[skip ci]` in the code commit message.
2. Import the repository into Vercel; Next.js is auto-detected.
3. Add all environment variables above for Production (and Preview if needed).
4. Deploy. Public site: `/`; admin: `/admin/login`.
5. Sign in and set the real WhatsApp number under **WhatsApp Settings**.
6. Upload product images through the Media Library and use them in product records. Data and image changes commit to GitHub and appear without a rebuild.

## Data files

`data/products.json`, `categories.json`, `orders.json`, `customers.json`, `settings.json`, `homepage.json`, `banners.json`, `navigation.json`, `subscribers.json`.

## Local verification

The production build and runtime flows were verified locally: home, product API, public settings sanitization, auth redirects, login/logout protection, all admin pages, product CRUD, media upload/list/delete, product detail, checkout page, WhatsApp draft creation and template, status/stock handling, and cleanup of test records.

## Known limitations

- No payment gateway is connected. Orders are Cash on Delivery and confirmed manually after the WhatsApp message is received.
- Login rate limiting is in-memory and best-effort on serverless; it is not globally shared across instances.
- GitHub Contents API writes retry once on SHA conflict. Very high concurrency can still require a manual retry.
- Images committed through the API are capped around 2MB after browser-side optimization to avoid GitHub API payload limits.
- `[skip ci]` prevents deployment loops, so new code changes require a normal commit without `[skip ci]`. Catalogue and order changes do not need a rebuild.
- WhatsApp opening depends on the customer’s device having WhatsApp installed or access to WhatsApp Web. The site never claims a message was sent automatically.
