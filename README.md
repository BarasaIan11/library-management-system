# Library Management System

A library management system API built with NestJS, TypeScript, PostgreSQL, and Prisma 6. The API data model covers users, roles, genres, and books. A React web app will be added separately.

## Setup

1. Install the API dependencies:

   ```sh
   cd api
   npm install
   ```

2. Copy the environment template and configure `api/.env`:

   ```sh
   cp .env.example .env
   ```

   Set `DATABASE_URL` to the hosted PostgreSQL URL. Set `JWT_SECRET` to a long random secret and keep `JWT_EXPIRES_IN` as a duration such as `1d`. Set `SEED_LIBRARIAN_EMAIL` and `SEED_LIBRARIAN_PASSWORD` to the credentials for the seeded librarian. The example values are placeholders only.

3. Create the database schema and seed the starter catalog:

   ```sh
   npx prisma migrate dev
   npx prisma generate
   npm run db:seed
   ```

4. Start the API:

   ```sh
   npm run start
   ```

The API listens on port 3000 by default. `api/.env` is ignored by Git; keep database credentials, JWT secrets, and the librarian password there and never commit them.

### Log in as the seeded librarian

After seeding, send `POST /auth/login` with the `SEED_LIBRARIAN_EMAIL` and `SEED_LIBRARIAN_PASSWORD` values from `api/.env`. The response contains an `accessToken`. Send it on librarian-only requests as `Authorization: Bearer <accessToken>`. The Postman collection saves the token automatically after a successful login; replace the sample login password with the local value.

### Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public; creates a patron account |
| POST | `/auth/login` | Public |
| GET | `/users/profile` | Authenticated |
| GET | `/genres` | Public |
| GET | `/genres/:id` | Public |
| POST | `/genres` | Librarian |
| PATCH | `/genres/:id` | Librarian |
| DELETE | `/genres/:id` | Librarian |
| GET | `/books` | Public; supports filters and pagination |
| GET | `/books/:id` | Public |
| POST | `/books` | Librarian |
| PATCH | `/books/:id` | Librarian |
| DELETE | `/books/:id` | Librarian; blocked when borrow history exists |
| GET | `/spaces` | Public |
| POST | `/borrow-requests` | Authenticated patron; `bookIds` array, up to 10 books |
| GET | `/borrow-requests/mine` | Authenticated patron |
| PATCH | `/borrow-requests/:id/cancel` | Owner; only while `REQUESTED` |
| GET | `/borrow-requests` | Librarian; optional `status`, `userId`, `page`, `limit` |
| GET | `/borrow-requests/:id` | Librarian |
| PATCH | `/borrow-requests/:id` | Librarian; status transition |
| POST | `/bookings` | Authenticated patron |
| GET | `/bookings/mine` | Authenticated patron |
| GET | `/bookings` | Librarian; optional `date`, `spaceId`, `status`, `page`, `limit` |
| PATCH | `/bookings/:id/cancel` | Owner or librarian |

Borrow requests follow `REQUESTED → APPROVED → BORROWED → RETURNED`, with
`REQUESTED → CANCELLED`, `APPROVED → CANCELLED`, `BORROWED → OVERDUE`, and
`OVERDUE → RETURNED` as the other allowed transitions. Moving to `BORROWED`
decreases `availableCopies` in the same transaction; returning the book increases
it and records the server-calculated fine. Fines are 10 per late day, rounded up
for any partial day. The librarian may set a future due date when marking a
request borrowed; otherwise the due date defaults to 14 days from the transition.

Bookings require a future or current calendar date and a start time before the end
time. A confirmed booking whose interval overlaps the requested interval in the
same space and date causes HTTP 409. Cancellation changes its status to
`CANCELLED`, which frees the interval for a later booking. The current overlap
check is an application-level read followed by create; concurrent requests can
race unless the database is later given a PostgreSQL exclusion constraint.

`GET /books` accepts `genreId`, `search`, `page`, `limit`, `sortBy` (`title` or `author`), and `order` (`asc` or `desc`). A paginated response has this shape:

```json
{
  "data": [],
  "meta": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "totalPages": 0
  }
}
```

Import [`docs/postman_collection.json`](docs/postman_collection.json) into Postman for example requests to each endpoint.

`POST /auth/login` allows at most 5 attempts per minute per client. The profile endpoint returns the authenticated user without `passwordHash`.

## Frontend (client)

The React and Vite frontend lives in `client/` and uses the API at `http://localhost:3000` by default.

```sh
cd client
npm install
npm run dev
```

Set `VITE_API_URL` in `client/.env` if the API runs at another address. That file contains only the public frontend API URL and is safe to commit; use `client/.env.example` as the template.

The frontend routes are `/` for the catalog and `/books/:id` for a book’s details.

## State and Auth (client)

The reading list is a plain array of book snapshots managed by `ReadingListContext`. Its reducer supports adding a book once, removing a book, clearing or replacing the list, and merging unique books. In a guest session it is stored in `localStorage` under `readingList:guest`; after login, the user's list is stored under `readingList:user:<id>`. On login, unique guest books merge into the account list and the guest entry is cleared. The Navbar shows a short notice when guest books are merged. Logging out switches back to the guest list without removing the account's saved list.

Registration creates a patron account and then logs the new user in. Login and registration store the returned user and access token in local storage; the Axios client sends the token as a Bearer header. On load, the client decodes the token expiry and clears malformed or expired credentials.

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Search and browse the catalog |
| `/books/:id` | Public | View a book |
| `/login` | Public | Sign in |
| `/register` | Public | Create an account |
| `/reading-list` | Public | View saved books |
| `/spaces/book` | Protected | Book and manage study-space bookings |
| `/borrow-requests` | Protected | Submit and track book borrowing requests |
| `/admin/borrow-requests` | Librarian | Review requests and update borrow status |
| `/admin/bookings` | Librarian | Filter and cancel study-space bookings |

Frontend route protection is a user-experience convenience, not a security boundary. The NestJS `JwtAuthGuard` and role guards enforce access on the server.

## Schema Decisions

- **Books reference genres through `genreId` (a foreign key).** The genre name and slug have one source of truth. Renaming a genre updates the value seen by every book, book records do not duplicate genre data, and filtering or querying books by genre is straightforward. PostgreSQL enforces referential integrity so a book cannot reference a missing genre.
- **`Role` is an enum.** PostgreSQL restricts role values to `PATRON` or `LIBRARIAN` at the database level.
- **`availableCopies` is stored separately from `totalCopies`.** Borrowing can reduce available copies while preserving the library’s total holdings.
- **ISBN and genre slug are unique.** ISBN identifies a book edition in the catalog, while a unique, stable slug gives each genre an unambiguous identifier for URLs and lookups.

## Prisma and Document Databases

Modeling this system in Prisma makes relations and migrations explicit: foreign keys and unique constraints are enforced by PostgreSQL, whereas a document database might represent related data as nested documents that need separate consistency decisions.
