# ሀ.ሌ.ታ

A custom wood and epoxy furniture portfolio, inquiry studio, and admin management dashboard built with the warm walnut-and-linen editorial aesthetic.

## Features

- **Public Portfolio**: Home, Products (search, category filter, pagination), Product Details (gallery, lightbox, auto-hiding empty specs, public reviews, related pieces), About, and Contact (general inquiry + custom order form with optional reference image upload).
- **Direct Channel Handoff**: *Ask About This Product* modal listing only enabled contact channels with pre-filled messages for WhatsApp & Email and a one-click Copy Message action for other channels.
- **Admin Dashboard** (`/#/admin`):
  - One-time first admin setup (permanently locks once created)
  - Scrypt password hashing, session regeneration on login, CSRF protection, and login attempt limiting
  - Overview dashboard with totals, average rating, recent pieces, and quick actions
  - Full management for Products (with multi-image upload and main image selection), Categories (blocks deleting categories with products), Inquiries (filterable with status updates), Reviews (search, filter, rating breakdown, hide/delete), Contact Settings, and Website Settings.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Visit **Admin Dashboard** from the footer link (or `/#/admin`) to run the one-time setup and create your administrator account.

## Reference MySQL Schema

The normalized MySQL 8 schema matching every table (`admins`, `categories`, `products`, `product_images`, `inquiries`, `product_reviews`, `contact_methods`, `website_settings`) is available at `database/schema.sql`.

## Security & Uploads

- Uploaded images are verified by real magic bytes (JPG, PNG, or WebP only), limited to 5 MB, saved with random hex filenames in `uploads/`, and served with `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`.
- All customer forms include a honeypot field, server-side length validation, and rate limiting by hashed IP.

## Backup Instructions

1. **Data**: Back up `data/workshop.json` (or for a MySQL deployment, run `mysqldump -u root -p wood_epoxy_workshop > backup.sql`).
2. **Uploads**: Back up the `uploads/` folder alongside the database file so all product and inquiry reference photos stay intact.
