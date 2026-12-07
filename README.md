# Library Management System

A library management system API built with NestJS, TypeScript, PostgreSQL, and Prisma 6. The API data model covers users, roles, genres, and books. A React web app will be added separately.

## Setup

1. Install the API dependencies:

   ```sh
   cd api
   npm install
   ```

2. Copy the environment template and set `DATABASE_URL` to your PostgreSQL connection string:

   ```sh
   cp .env.example .env
   ```

3. Create the database schema and seed the starter catalog:

   ```sh
   npx prisma migrate dev --name init
   npx prisma generate
   npm run db:seed
   ```

4. Start the API:

   ```sh
   npm run start
   ```

The API listens on port 3000 by default. `api/.env` is ignored by Git; keep database credentials there and never commit them.

## Schema Decisions

- **Books reference genres through `genreId` (a foreign key).** The genre name and slug have one source of truth. Renaming a genre updates the value seen by every book, book records do not duplicate genre data, and filtering or querying books by genre is straightforward. PostgreSQL enforces referential integrity so a book cannot reference a missing genre.
- **`Role` is an enum.** PostgreSQL restricts role values to `PATRON` or `LIBRARIAN` at the database level.
- **`availableCopies` is stored separately from `totalCopies`.** Borrowing can reduce available copies while preserving the library’s total holdings.
- **ISBN and genre slug are unique.** ISBN identifies a book edition in the catalog, while a unique, stable slug gives each genre an unambiguous identifier for URLs and lookups.

## Prisma and Document Databases

Modeling this system in Prisma makes relations and migrations explicit: foreign keys and unique constraints are enforced by PostgreSQL, whereas a document database might represent related data as nested documents that need separate consistency decisions.
