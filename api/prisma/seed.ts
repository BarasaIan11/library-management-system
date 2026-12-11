import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const genres = [
  { name: 'Fiction', slug: 'fiction' },
  { name: 'Science', slug: 'science' },
  { name: 'History', slug: 'history' },
  { name: 'Technology', slug: 'technology' },
];

const books = [
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '9780061120084', genre: 'fiction', totalCopies: 8 },
  { title: 'Nineteen Eighty-Four', author: 'George Orwell', isbn: '9780451524935', genre: 'fiction', totalCopies: 6 },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', isbn: '9780743273565', genre: 'fiction', totalCopies: 5 },
  { title: 'The Catcher in the Rye', author: 'J. D. Salinger', isbn: '9780316769488', genre: 'fiction', totalCopies: 4 },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '9780553380163', genre: 'science', totalCopies: 5 },
  { title: 'The Selfish Gene', author: 'Richard Dawkins', isbn: '9780393316049', genre: 'science', totalCopies: 3 },
  { title: 'Cosmos', author: 'Carl Sagan', isbn: '9780345539434', genre: 'science', totalCopies: 5 },
  { title: 'The Elegant Universe', author: 'Brian Greene', isbn: '9780307885159', genre: 'science', totalCopies: 2 },
  { title: 'The Guns of August', author: 'Barbara W. Tuchman', isbn: '9780143127741', genre: 'history', totalCopies: 4 },
  { title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '9780062316097', genre: 'history', totalCopies: 7 },
  { title: 'The Wright Brothers', author: 'David McCullough', isbn: '9780143117001', genre: 'history', totalCopies: 3 },
  { title: '1776', author: 'David McCullough', isbn: '9780307271037', genre: 'history', totalCopies: 4 },
  { title: 'Clean Code', author: 'Robert C. Martin', isbn: '9780132350884', genre: 'technology', totalCopies: 6 },
  { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', isbn: '9781491950357', genre: 'technology', totalCopies: 4 },
  { title: 'Design Patterns', author: 'Erich Gamma, Richard Helm, Ralph Johnson, and John Vlissides', isbn: '9780201633610', genre: 'technology', totalCopies: 3 },
  { title: 'Fundamentals of Software Architecture', author: 'Mark Richards and Neal Ford', isbn: '9780134494166', genre: 'technology', totalCopies: 4 },
];

const spaces = [
  { name: 'Room A', seats: 4 },
  { name: 'Room B', seats: 6 },
  { name: 'Quiet Pod', seats: 1 },
  { name: 'Group Hall', seats: 12 },
];

async function main(): Promise<void> {
  const librarianEmail = process.env.SEED_LIBRARIAN_EMAIL;
  const librarianPassword = process.env.SEED_LIBRARIAN_PASSWORD;
  if (!librarianEmail || !librarianPassword) {
    throw new Error('SEED_LIBRARIAN_EMAIL and SEED_LIBRARIAN_PASSWORD must be configured');
  }

  const genreIds = new Map<string, number>();

  for (const genre of genres) {
    const savedGenre = await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: { name: genre.name },
      create: genre,
    });
    genreIds.set(genre.slug, savedGenre.id);
  }

  for (const book of books) {
    const genreId = genreIds.get(book.genre);
    if (genreId === undefined) {
      throw new Error(`Unknown genre slug: ${book.genre}`);
    }

    const { genre: _genre, ...bookData } = book;
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      update: { ...bookData, genreId },
      create: { ...bookData, genreId, availableCopies: book.totalCopies },
    });
  }

  for (const space of spaces) {
    await prisma.space.upsert({
      where: { name: space.name },
      update: { seats: space.seats },
      create: space,
    });
  }

  const passwordHash = await bcrypt.hash(librarianPassword, 10);
  await prisma.user.upsert({
    where: { email: librarianEmail },
    update: { name: 'Library Librarian', passwordHash, role: Role.LIBRARIAN },
    create: {
      email: librarianEmail,
      name: 'Library Librarian',
      passwordHash,
      role: Role.LIBRARIAN,
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
