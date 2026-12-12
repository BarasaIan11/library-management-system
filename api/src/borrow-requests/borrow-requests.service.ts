import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReservationsService } from '../reservations/reservations.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const ACTIVE_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];
const TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  REQUESTED: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
  APPROVED: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
  BORROWED: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
  OVERDUE: [BorrowStatus.RETURNED],
  RETURNED: [],
  CANCELLED: [],
};

function pagination(value: string | undefined, fallback: number, max: number): number {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  return Math.max(1, Math.min(max, Number(value)));
}
@Injectable()
export class BorrowRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reservations: ReservationsService,
  ) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    return this.prisma.$transaction(async (tx) => {
      const books = await tx.book.findMany({ where: { id: { in: dto.bookIds } } });
      const found = new Map(books.map((book) => [book.id, book]));
      for (const bookId of dto.bookIds) {
        const book = found.get(bookId);
        if (!book) throw new NotFoundException(`Book ${bookId} not found`);
        const existing = await tx.borrowRequest.findFirst({
          where: { userId, bookId, status: { in: ACTIVE_STATUSES } },
        });
        if (existing) {
          throw new ConflictException(`An active request already exists for ${book.title}`);
        }
        const readyReservation = await tx.reservation.findFirst({
          where: { userId, bookId, status: ReservationStatus.READY },
        });
        const readyCount = await tx.reservation.count({
          where: { bookId, status: ReservationStatus.READY },
        });
        if (!readyReservation && book.availableCopies - readyCount <= 0) {
          throw new ConflictException(`${book.title} is reserved for people on the waitlist`);
        }
        if (readyReservation) {
          await tx.reservation.update({
            where: { id: readyReservation.id },
            data: { status: ReservationStatus.FULFILLED },
          });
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

  async list(status?: string, userIdValue?: string, pageValue?: string, limitValue?: string) {
    const where: Prisma.BorrowRequestWhereInput = {};
    if (status) {
      if (!Object.values(BorrowStatus).includes(status as BorrowStatus)) {
        throw new BadRequestException('Invalid borrow request status');
      }
      where.status = status as BorrowStatus;
    }
    if (userIdValue !== undefined) {
      const userId = Number(userIdValue);
      if (!Number.isInteger(userId) || userId < 1) throw new BadRequestException('userId must be an integer');
      where.userId = userId;
    }
    const page = pagination(pageValue, 1, Number.MAX_SAFE_INTEGER);
    const limit = pagination(limitValue, 10, 100);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.borrowRequest.findMany({
        where, skip: (page - 1) * limit, take: limit,
        orderBy: { requestDate: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          book: { select: { id: true, title: true, author: true } },
        },
      }),
      this.prisma.borrowRequest.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: number) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: { select: { id: true, title: true, author: true } },
      },
    });
    if (!request) throw new NotFoundException('Borrow request not found');
    return request;
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.borrowRequest.findUnique({ where: { id } });
      if (!current) throw new NotFoundException('Borrow request not found');
      if (!TRANSITIONS[current.status].includes(dto.status)) {
        throw new ConflictException(`Cannot change ${current.status} to ${dto.status}`);
      }
      const data: Prisma.BorrowRequestUpdateManyMutationInput = { status: dto.status };
      if (dto.status === BorrowStatus.BORROWED) {
        const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(Date.now() + 14 * 86400000);
        if (Number.isNaN(dueDate.getTime()) || dueDate <= new Date()) {
          throw new BadRequestException('dueDate must be in the future');
        }
        const inventory = await tx.book.updateMany({
          where: { id: current.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (!inventory.count) throw new ConflictException('No copies available');
        data.dueDate = dueDate;
      }
      if (dto.status === BorrowStatus.RETURNED) {
        const returnDate = new Date();
        data.returnDate = returnDate;
        data.fineAmount = current.dueDate ? calculateFine(current.dueDate, returnDate) : 0;
        await tx.book.update({ where: { id: current.bookId }, data: { availableCopies: { increment: 1 } } });
        await this.reservations.promoteNext(tx, current.bookId);
      }
      const changed = await tx.borrowRequest.updateMany({
        where: { id, status: current.status },
        data,
      });
      if (!changed.count) throw new ConflictException('Borrow request has already changed');
      return tx.borrowRequest.findUniqueOrThrow({
        where: { id },
        include: {
          user: { select: { id: true, name: true, email: true } },
          book: { select: { id: true, title: true, author: true } },
        },
      });
    });
  }
}
