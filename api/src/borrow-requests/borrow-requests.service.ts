import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const ACTIVE_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];
@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    return this.prisma.$transaction(async (tx) => {
      const books = await tx.book.findMany({ where: { id: { in: dto.bookIds } } });
      const found = new Map(books.map((book) => [book.id, book]));
      for (const bookId of dto.bookIds) {
        const book = found.get(bookId);
        if (!book) throw new NotFoundException(`Book ${bookId} not found`);
        if (book.availableCopies < 1) {
          throw new ConflictException(`No copies available for ${book.title}`);
        }
        const existing = await tx.borrowRequest.findFirst({
          where: { userId, bookId, status: { in: ACTIVE_STATUSES } },
        });
        if (existing) {
          throw new ConflictException(`An active request already exists for ${book.title}`);
        }
      }
      return Promise.all(
        dto.bookIds.map((bookId) => {
          const book = found.get(bookId)!;
          return tx.borrowRequest.create({
            data: {
              userId,
              bookId,
              bookTitle: book.title,
              bookAuthor: book.author,
              status: BorrowStatus.REQUESTED,
              fineAmount: 0,
            },
          });
        }),
      );
    });
  }

  mine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
      include: { book: { select: { id: true, title: true, author: true } } },
    });
  }

  async cancel(userId: number, id: number) {
    const request = await this.prisma.borrowRequest.findFirst({ where: { id, userId } });
    if (!request) throw new NotFoundException('Borrow request not found');
    if (request.status !== BorrowStatus.REQUESTED) {
      throw new ConflictException('Only requested borrows can be cancelled');
    }
    const changed = await this.prisma.borrowRequest.updateMany({
      where: { id, userId, status: BorrowStatus.REQUESTED },
      data: { status: BorrowStatus.CANCELLED },
    });
    if (!changed.count) throw new ConflictException('Borrow request has already changed');
    return this.prisma.borrowRequest.findUniqueOrThrow({ where: { id } });
  }
}
