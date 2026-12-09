# SmartShopping

A full online clothing store: a storefront, an admin panel and a database-backed backend, built with Next.js 14 (App Router), Prisma, PostgreSQL and Tailwind CSS.

Every storefront page reads directly from the database on each request, so anything you change in the admin panel (products, prices, images, categories, home page text) appears on the site as soon as you save.

## Features

**Storefront:** home page (hero, categories, featured items, promotion banner, new arrivals), shop with search, sale filter and sorting, category pages, product pages with an image gallery and size/color options, cart, and cash-on-delivery checkout. It works on phones, tablets and desktops.

**Admin panel (`/admin`):**
- **Dashboard:** revenue, orders, products, subscribers, a 14-day revenue chart, best sellers, recent orders, out-of-stock alerts.
- **Products:** add, edit and delete products; upload several images with previews, reorder them, or add them by URL. Set price, sale price, category, sizes, colors and availability (in stock, pre-order, out of stock). Publish or hide products and mark them as featured.
- **Categories:** create, edit and delete categories. Each has a cover image and display order, and you choose whether it shows in the menu and on the home page.
- **Orders:** list, search and filter orders (including a "New" filter), open an order to see the customer's details, products and delivery address, update its status, and read its full history.
- **New-order alerts:** a bell with a count, a pop-up with a sound, and the tab title update within 15 seconds of a new order. A WhatsApp message is also sent to your number (see below).
- **WhatsApp alerts:** set your WhatsApp number, turn alerts on or off, send a test message, and see a delivery log.
- **Site content:** announcement bar, hero section, home page sections, promotion banner, footer, contact details, social links, product page information, currency (default `Rs.`), flat delivery charge and tax rate.
- **Subscribers:** email addresses from the newsletter sign-up form.
- **Account:** change your display name and username, and change your password.

**Security:**
- Passwords are hashed with bcrypt (12 rounds) and never stored in plain text.
- Admin sessions use signed, HttpOnly, SameSite cookies, checked against the database on every request. Changing your password signs out every other device.
- All admin APIs require a session and reject cross-site requests (CSRF protection).
- Login and order endpoints are rate-limited.
- All input is validated on the server.
- Order prices are always recalculated on the server; prices sent by the browser are never trusted.
- Uploaded files are checked to be real images, then re-encoded as WebP, resized to at most 1600px, and stripped of metadata.

**Prices:** all prices are in Pakistani Rupees and shown like `Rs. 2,500`. A flat delivery charge (set in **Site content → Delivery & tax**) is added to every order and shown in the cart and at checkout. There is no free-shipping rule.

## WhatsApp order alerts

When a customer places an order, two notifications happen:

1. **Admin panel:** the order is saved and appears immediately under the bell icon and in **Orders**.
2. **WhatsApp:** a message is sent automatically to your number, in the background, so checkout is never slowed down:

```
New Order Received!

Order ID: #SS-261209-5FA382
Customer: Ahmed
Phone: 03XXXXXXXXX

Product: Classic Oxford Shirt (Navy / M)
Quantity: 2
Price: Rs. 11,200

Delivery: Rs. 250
Total: Rs. 22,650
Address: House 12, Gulberg, Lahore

Please check the admin panel for complete order details.
```

How delivery is kept reliable:
- **The order always comes first.** It is saved even if WhatsApp is down or not set up.
- **Failures are retried automatically,** up to 3 attempts at least 1 minute apart, while the admin panel is open. After that, use **Send WhatsApp alert now** on the order page.
- **No duplicates.** An order is sent at most once, even if retries overlap.
- **Everything is logged.** Each attempt and its result appear in the order's history and in **Admin → WhatsApp alerts → Recent delivery log**.
- **Credentials stay on the server.** They are read only from environment variables, never stored in the database or sent to the browser.

### Setup: choose one provider

Set your number in **Admin → WhatsApp alerts**. Then add the provider's credentials to `.env`, restart the server, and press **Send test message**.

**A. Meta WhatsApp Cloud API** (official; best for a live store)
1. Create a Meta Business account and an app with the WhatsApp product at developers.facebook.com.
2. Add and verify the phone number that will *send* the alerts. It must be a number that isn't already in use on the WhatsApp app. Copy its **Phone number ID**.
3. Create a **permanent access token** (System User in Business Settings, with the `whatsapp_business_messaging` permission).
4. Create a message template named `new_order_alert`, category *Utility*, language English, and submit it for approval. The body has 6 variables:
   ```
   New Order Received!
   Order ID: {{1}}
   Customer: {{2}}
   Phone: {{3}}
   Products: {{4}}
   Total: {{5}}
   Address: {{6}}
   Please check the admin panel for complete order details.
   ```
5. Set the following in `.env`:
   ```
   WHATSAPP_ACCESS_TOKEN="..."
   WHATSAPP_PHONE_NUMBER_ID="..."
   WHATSAPP_TEMPLATE_NAME="new_order_alert"
   WHATSAPP_TEMPLATE_LANG="en"
   ```
   Without a template, Meta only delivers the plain-text message if your phone has messaged the business number in the last 24 hours, so the template is what makes alerts reliable.

**B. Twilio WhatsApp** (quickest to try)
1. Create a Twilio account and open *Messaging → Try it out → Send a WhatsApp message*.
2. From your WhatsApp, send the sandbox's join code to the sandbox number so it can message you.
3. Set the following in `.env`:
   ```
   TWILIO_ACCOUNT_SID="AC..."
   TWILIO_AUTH_TOKEN="..."
   TWILIO_WHATSAPP_FROM="whatsapp:+14155238886"
   ```
   For a live store, register your own WhatsApp sender with Twilio, and use an approved template if Twilio requires one.

## Local setup

Requirements: Node.js 20.12 or newer (developed on Node 24) and a PostgreSQL database.
A free [Neon](https://neon.tech) database works well; you can use the same one as production
or a separate Neon branch for development.

```bash
npm install
cp .env.example .env          # then set DATABASE_URL and SESSION_SECRET (see the comments in the file)
npx prisma migrate deploy     # creates the database tables
npm run db:seed               # adds categories, starter products and the admin account
npm run dev                   # http://localhost:3000
```

`db:seed` prints the admin username and a generated password the first time it runs. To choose your own instead, set `ADMIN_USERNAME`, `ADMIN_DISPLAY_NAME` and `ADMIN_PASSWORD` in `.env` before seeding. Running the seed again is safe: it never overwrites existing data.

- Storefront: `http://localhost:3000`
- Admin login: `http://localhost:3000/admin-login`

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / production server |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed an empty database |
| `npm run db:studio` | Browse and edit the database in your browser |
| `npm run admin:reset-password -- <username> [newPassword]` | Reset a forgotten admin password (run on the server) |
| `npm run lint` / `npm run typecheck` | Code checks |

## Deployment

The database (PostgreSQL) holds everything, including uploaded images, so the app needs no
persistent disk and runs on serverless hosts.

### Vercel (recommended)

1. Import the GitHub repository into Vercel (framework: Next.js, build command `npm run build`).
2. **Database:** in the Vercel project open **Storage > Create Database > Neon (Postgres)** and connect it
   to the project. This adds `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`) automatically.
3. **Settings > Environment Variables:** add `SESSION_SECRET` (generate one with the command in `.env.example`),
   plus any WhatsApp variables you use.
4. Redeploy. Every build runs `scripts/migrate.mjs`, which checks the settings above and applies database
   migrations, so the tables are always up to date. If a required setting is missing the build stops with a
   clear message instead of deploying a broken site.
5. Fill the empty database once from your computer: set `DATABASE_URL` in `.env` to the same Neon URL and
   run `npm run db:seed` (prints the admin password), or sign in with your existing admin if you copied data.

### VPS or any Node host

```bash
git clone <your repo> && cd websit
npm ci
cp .env.example .env     # set DATABASE_URL (PostgreSQL) and SESSION_SECRET
npm run build            # also applies migrations
npm run db:seed          # first time only (prints the admin password once)
npm start                # listens on port 3000; use PORT=8080 npm start to change it
```

- Keep the process running with `pm2 start npm --name smartshopping -- start` or a systemd service.
- Put Nginx or Caddy in front for HTTPS. Admin cookies are marked `Secure` in production, so the site must be served over HTTPS.
- **Backups:** use your database provider's backups (Neon keeps point-in-time history) or `pg_dump`.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string (`postgresql://...`) |
| `DATABASE_URL_UNPOOLED` | no | Direct (non-pooled) connection used for migrations; set automatically by Vercel's Neon integration |
| `SESSION_SECRET` | yes | At least 32 random characters; signs admin sessions. Changing it signs everyone out. |
| `ADMIN_USERNAME` / `ADMIN_DISPLAY_NAME` / `ADMIN_PASSWORD` | no | Used only by the seed to create the first admin |
| `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` / `WHATSAPP_TEMPLATE_NAME` / `WHATSAPP_TEMPLATE_LANG` | for Meta | Meta WhatsApp Cloud API credentials and approved template |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_WHATSAPP_FROM` | for Twilio | Twilio WhatsApp credentials and sender |
| `WHATSAPP_PROVIDER` | no | `meta` or `twilio`, if both are configured |
| `WHATSAPP_ADMIN_NUMBER` | no | Fallback alert number if none is saved in the admin panel |
| `INSECURE_COOKIES` | no | `true` lets admin login work over plain HTTP in production (not recommended) |

## Project structure

```
prisma/
  schema.prisma              database models
  migrations/                SQL migrations
  seed.ts                    starter data and first admin account
  reset-admin-password.ts    password recovery tool
src/
  app/(store)/               storefront pages (home, shop, category, product, cart, checkout)
  app/admin/                 admin panel pages
  app/admin-login/           admin sign-in
  app/api/                   REST endpoints (admin/* require a session)
  app/media/[name]/          serves uploaded images
  components/store|admin/    UI components
  lib/                       database, auth, sessions, validation, pricing, storage, content
  middleware.ts              blocks /admin and /api/admin without a valid session
```

## API overview

Public: `GET /api/products`, `POST /api/cart/quote`, `POST /api/orders`, `POST /api/newsletter`, `POST /api/auth/login`, `POST /api/auth/logout`.

Admin (session required): `/api/admin/products[/:id]`, `/api/admin/categories[/:id]`, `/api/admin/orders/:id`, `/api/admin/uploads`, `/api/admin/content`, `/api/admin/account`, `/api/admin/account/password`.

Admin notifications: `GET/POST /api/admin/notifications` (new-order feed / mark all as read), `GET/PUT /api/admin/notifications/settings`, `POST /api/admin/notifications/test`, `POST /api/admin/orders/:id` (re-send a WhatsApp alert).

All prices in the API are integer paisa, 1/100 of a rupee (for example, `250000` means Rs. 2,500).
