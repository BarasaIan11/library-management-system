# Library Management System

A full-stack library platform for discovering books, managing borrowing and returns, reserving scarce copies through a first-come waitlist, and booking study spaces. Patrons can manage their reading lists and requests; librarians can manage the catalog and operate borrowing and booking workflows. The API is built with NestJS, PostgreSQL, and Prisma 6, with a React and Vite client.

## Live demo

- Frontend: <FRONTEND_URL>
- API: <API_URL>
- Librarian: use the seeded `SEED_LIBRARIAN_EMAIL`; the password is configured in the deployment environment. See [DEPLOYMENT.md](DEPLOYMENT.md) for safe seeding instructions.
- Patron: register an account from the frontend.

These URLs are placeholders until deployment is complete.

## SDG alignment

### SDG 4: Quality Education

The searchable catalog, borrowing workflow, and book availability information help people find and access learning materials. Study-space bookings give patrons a way to plan time and space for reading, study, and group work.

### SDG 10: Reduced Inequalities

When copies are scarce, reservations are served in the order patrons joined the waitlist. A READY hold is counted against effective availability until that patron submits a borrow request, helping make access predictable and fair.

## Features

### Catalog and search

- Browse and search a catalog of books, authors, and genres.
- Filter and paginate catalog results; view book details and copy counts.
- Librarians can create, update, and remove catalog entries and genres.

### Accounts and roles

- Register and log in with bearer-token authentication.
- Patron and librarian roles are enforced on the API.
- Public registration always creates a patron account.

### Reading list

- Save books in a personal reading list; guest lists merge into the account on login.
- Use saved books to submit a multi-book borrow request.

### Borrow requests and fines

- Patrons submit, view, and cancel requests that are still REQUESTED.
- Librarians approve, issue, and return books using an explicit status lifecycle.
- Copy availability changes when a book is issued and returned.
- Late fees use a fixed daily rate and round partial late days up.

### Study-space bookings

- View spaces and reserve a date and time.
- Confirmed overlapping bookings for the same space are rejected.
- Patrons manage their bookings; librarians can filter and cancel bookings.

### Waitlist and reservations

- Join the waitlist when effective availability is exhausted.
- Queue position is derived from earlier WAITING reservation IDs; it is not stored and can change as the queue changes.
- When a copy becomes available, the oldest WAITING reservation is promoted to READY.
- READY reservations reserve available copies. A patron submitting a borrow request for that book fulfills their READY reservation in the same transaction.
- Patrons can cancel WAITING or READY reservations. Cancelling a READY reservation promotes the next person.

### Librarian admin

- Review and filter borrow requests, update valid lifecycle statuses, and see due dates and fines.
- Filter bookings by date, space, and status; cancel confirmed bookings.

## Technology stack

| Area | Technology |
| --- | --- |
| API | NestJS, TypeScript, Passport JWT, class-validator |
| Database | PostgreSQL |
| ORM and migrations | Prisma 6 and Prisma Client |
| Web client | React, Vite, React Router, Tailwind CSS |
| API tests | Vitest, Nest TestingModule, Supertest |
| Deployment targets | Render (API), Vercel (client) |

## Architecture overview

HTTP requests enter NestJS controllers, where guards and DTO validation check authentication, role, and input. Services apply the borrowing, reservation, and booking rules. Prisma performs database queries and transactions; PostgreSQL stores the relational data and enforces foreign keys, unique constraints, and enum values. The React client calls the API through the shared Axios client, which adds the saved bearer token.

```text
React client → NestJS controller → NestJS service → Prisma → PostgreSQL
```

## Project structure

```text
api/                 NestJS API, Prisma schema, migrations, and seed script
client/              React and Vite web application
docs/postman_collection.json
docs/screenshots/    Screenshot placeholders for project documentation
DEPLOYMENT.md        [Render and Vercel setup](DEPLOYMENT.md)
CONTRIBUTIONS.md     [Individual contribution statement](CONTRIBUTIONS.md)
```

## Local setup

### Prerequisites

- Node.js 22 or compatible current LTS and npm.
- A PostgreSQL database reachable from the development machine.

### API

```sh
cd api
npm install
cp .env.example .env
```

Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `SEED_LIBRARIAN_EMAIL`, and `SEED_LIBRARIAN_PASSWORD` in `api/.env`. For local development, set `FRONTEND_URL=http://localhost:5173` and `PORT=3000`. Keep real credentials in `.env`; it is gitignored.

```sh
npx prisma migrate dev
npx prisma generate
npm run db:seed
npm run start:dev
```

The seed inserts the starter genres, books, study spaces, and librarian account. It requires both seed librarian variables.

### Client

In another terminal:

```sh
cd client
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in `client/.env` to the API origin (default local API: `http://localhost:3000`).

### Tests and builds

Run scripts from their package directory; there are intentionally no root npm scripts.

```sh
cd api
npm test
npm run test:e2e
npm run build

cd ../client
npm run lint
npm run build
```

The e2e suite runs a real Nest application with Prisma replaced by a mock, so it does not need a database. Database migrations and seed commands do need a valid PostgreSQL URL.

## API endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public; creates a patron |
| POST | `/auth/login` | Public |
| GET | `/users/profile` | Authenticated |
| GET | `/genres`, `/genres/:id` | Public |
| POST, PATCH, DELETE | `/genres`, `/genres/:id` | Librarian |
| GET | `/books`, `/books/:id` | Public |
| POST, PATCH, DELETE | `/books`, `/books/:id` | Librarian |
| GET | `/spaces` | Public |
| POST | `/borrow-requests` | Authenticated patron; send `bookIds` |
| GET | `/borrow-requests/mine` | Authenticated patron |
| PATCH | `/borrow-requests/:id/cancel` | Owning patron; only REQUESTED |
| GET | `/borrow-requests`, `/borrow-requests/:id` | Librarian |
| PATCH | `/borrow-requests/:id` | Librarian |
| POST | `/bookings` | Authenticated patron |
| GET | `/bookings/mine` | Authenticated patron |
| GET | `/bookings` | Librarian |
| PATCH | `/bookings/:id/cancel` | Owning patron or librarian |
| POST | `/reservations` | Authenticated patron |
| GET | `/reservations/mine` | Authenticated patron |
| PATCH | `/reservations/:id/cancel` | Owning patron; WAITING or READY |
| GET | `/reservations` | Librarian |

List endpoints support pagination with `page` and `limit`. Borrow request lists also accept `status` and `userId`; reservation lists accept `status` and `bookId`; booking lists accept `date`, `spaceId`, and `status`. See the imported [Postman collection](docs/postman_collection.json) for request examples.

## Schema Decisions

- **Books reference genres through `genreId` (a foreign key).** The genre name and slug have one source of truth. Renaming a genre updates the value seen by every book, book records do not duplicate genre data, and filtering or querying books by genre is straightforward. PostgreSQL enforces referential integrity so a book cannot reference a missing genre.
- **`Role` is an enum.** PostgreSQL restricts role values to `PATRON` or `LIBRARIAN` at the database level.
- **`availableCopies` is stored separately from `totalCopies`.** Borrowing can reduce available copies while preserving the library’s total holdings.
- **ISBN and genre slug are unique.** ISBN identifies a book edition in the catalog, while a unique slug gives each genre an unambiguous identifier for URLs and lookups.
- **Reservations reference books and users through foreign keys.** A reservation does not copy book or patron data, and PostgreSQL prevents dangling references.
- **Reservation queue position is calculated, not stored.** The position is based on the number of earlier WAITING reservation IDs for the same book, so it cannot become stale after a cancellation or promotion.
- **Reservation status is an enum.** It constrains persisted values to WAITING, READY, FULFILLED, or CANCELLED.

## Testing

Unit tests cover the highest-risk rules: reservation duplication and eligibility, FIFO READY promotion and copy limits, ownership checks, booking interval overlap boundaries, valid borrow transitions, server-side return dates, and late-fine calculation. E2E tests run the Nest application with a mocked Prisma provider and check authentication, librarian authorization, DTO validation, and protection against privilege escalation during registration. The tests do not replace a live PostgreSQL migration and integration check.

## Known limitations and future work

- READY holds do not expire automatically; add a hold deadline and scheduled expiry/promotion process.
- Booking overlap validation is an application-level read followed by create. Concurrent requests can race; a PostgreSQL exclusion constraint or serialized booking transaction would strengthen it.
- Patrons are not notified by email or push when a reservation becomes READY; add a notification channel and delivery retries.
- The current fine rate is a fixed constant and may need configuration or policy-specific rules.
- Add database-backed integration tests and monitor deployed behavior after a real migration.

## Screenshots

Add project screenshots at these paths when available:

![Catalog home screenshot](docs/screenshots/home.png)
![Book detail screenshot](docs/screenshots/book-detail.png)
![Reading list screenshot](docs/screenshots/reading-list.png)
![Waitlist button screenshot](docs/screenshots/waitlist.png)
![My reservations screenshot](docs/screenshots/my-reservations.png)
![Space booking screenshot](docs/screenshots/space-booking.png)
![Librarian borrow requests screenshot](docs/screenshots/admin-borrow-requests.png)
![Librarian bookings screenshot](docs/screenshots/admin-bookings.png)

No screenshots have been added yet.
