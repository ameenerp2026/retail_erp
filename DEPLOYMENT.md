# Deployment

Needs Node.js 22 or later and PostgreSQL 14 or later.

## Backend

1. Set the environment variables listed in `backend/.env.example`. In production:
   - `NODE_ENV=production`
   - `JWT_SECRET`: a new random value, different from every development value
   - `CORS_ORIGINS`: the exact address of the frontend, with https
   - `TRUST_PROXY`: the number of reverse proxies in front of the server
2. Back up the database, then run in `backend/`:

   ```
   npm ci
   npm run build
   npx prisma migrate deploy
   npm run seed
   npm start
   ```

   The seed can be run again safely. On a database without users it also creates
   the company and the first administrator, from these variables: `COMPANY_NAME`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters) and `ADMIN_NAME`
   (optional). Remove `ADMIN_PASSWORD` from the environment afterwards.
   If your global administrator is not `admin@streamys.in`, always set
   `ADMIN_EMAIL` when you run the seed.
3. Point the health check of your host at `GET /health`.

Serve the API over HTTPS only.

## Frontend

1. Set `VITE_API_BASE_URL` to the address of the backend. It is built into the
   files, so build again after changing it.
2. Run in `frontend/`:

   ```
   npm ci
   npm run build
   ```

3. Serve `frontend/dist` as static files. Send every unknown path to
   `index.html`, or reloading a page such as `/finance/ledger` gives a 404.

## Before the first real invoice

Check the GST rate of every HSN code. `prisma/hsn_seed.ts` contains sample codes
and rates that may be out of date; invoice drafts use the rate that is stored.

## Not available yet

- The dashboard figures and the Products, Brands, Barcode, Inv. Config, Activity
  and Kitting tabs show sample data. They have no backend, so nothing is saved.
- Pricing, vendor mapping, the inventory dashboard, stock, inventory months and
  user licenses are shown as "coming soon". They have no backend.
- E-invoices and e-way bills are saved as drafts only. They are not sent to the
  government portals, so they have no IRN or EWB number.
- Exchange rates are entered by hand.
