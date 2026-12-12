# Deployment

## Hosting dashboard commands

### Render API service

- **Root Directory:** `api`
- **Build Command:**

  ```sh
  npm install && npx prisma generate && npm run build
  ```

- **Start Command:**

  ```sh
  npx prisma migrate deploy && node dist/main.js
  ```

- **Environment variables:** `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `FRONTEND_URL`. Add `SEED_LIBRARIAN_EMAIL` and `SEED_LIBRARIAN_PASSWORD` only if seeding the librarian from this service. Set `FRONTEND_URL` to the deployed Vercel origin. Render supplies `PORT`.

### Vercel client

- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment variable:** `VITE_API_URL` = the deployed Render API URL (for example, `https://your-api.onrender.com`).
- `client/vercel.json` rewrites SPA routes to `index.html` so React Router paths resolve on refresh.

## API deployment steps

1. Create a Render web service from this repository and set its root directory to `api`.
2. Add the environment variables above. Use a strong random `JWT_SECRET`; do not commit it or paste it into issue trackers.
3. Configure a PostgreSQL connection string for `DATABASE_URL`. If the provider offers pooled and direct URLs, use the direct connection for schema migrations unless the provider explicitly supports migrations through its pooler.
4. Deploy using the build and start commands above. The start command applies committed migrations with `prisma migrate deploy` before launching NestJS.
5. Set the `FRONTEND_URL` origin after the Vercel site is created so browser CORS requests are allowed.

## Client deployment steps

1. Create a Vercel project from this repository and set its root directory to `client`.
2. Add `VITE_API_URL` with the Render API origin, without an endpoint path.
3. Deploy with `npm run build` and output directory `dist`.
4. Verify a deep link such as `/books/1` loads directly and after refresh.

## Seeding production

Run the seed script locally from `api/` only after the production migration has succeeded. Supply the production `DATABASE_URL`, `SEED_LIBRARIAN_EMAIL`, and `SEED_LIBRARIAN_PASSWORD` through a secure local environment or the ignored `api/.env`; do not commit the production URL or credentials.

```sh
cd api
npm run db:seed
```

The seed is idempotent for genres, books, spaces, and the librarian account. Treat the configured librarian password as a secret and use a unique password for the deployed environment.

## Smoke test checklist

- [ ] `GET <API_URL>/books` and `GET <API_URL>/spaces` return successful responses.
- [ ] Register a patron and log in; confirm authenticated requests work.
- [ ] Register with a caller-supplied librarian role and confirm the resulting account remains a patron.
- [ ] Log in with the seeded librarian and confirm librarian-only routes are available.
- [ ] Join a waitlist for an unavailable book; verify it appears under My reservations.
- [ ] Return a borrowed copy and verify the oldest waiting reservation becomes READY.
- [ ] Submit a borrow request for the READY book and verify the reservation is fulfilled.
- [ ] Confirm an overlapping space booking is rejected and a cancelled booking can be replaced.
- [ ] Refresh `/books/1`, `/reservations`, and librarian routes on the deployed frontend.
- [ ] Confirm browser requests succeed with the configured `FRONTEND_URL` and `VITE_API_URL`.

## Issues and fixes

- Prisma Client was not generated on a fresh deploy (edit if this did not happen to you): run `npx prisma generate` in the build command before `npm run build`.
- `migrate dev` is for local development and may prompt or use a shadow database; deploy with `npx prisma migrate deploy` instead (edit if this did not happen to you).
- Browser requests were blocked by CORS until `FRONTEND_URL` was set to the frontend origin (edit if this did not happen to you).
- React Router deep links returned 404 on Vercel until `client/vercel.json` rewrote paths to `/index.html` (edit if this did not happen to you).
- A pooled Neon connection string may not support migration operations; use a direct connection string for migrations and the provider’s recommended application connection (edit if this did not happen to you).
- The free-tier API may take time to wake after inactivity, so the first request can be slower (edit if this did not happen to you).

## Deployment status

The Render and Vercel configuration is prepared, but this repository has not been deployed from this workspace. The reservation migration SQL is committed; it could not be applied here because `DATABASE_URL` was missing from the local `api/.env` during the migration attempt. Apply it in an environment with the configured database before considering the waitlist live.
