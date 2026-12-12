import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';

const ACTIVE_BORROW_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

function pagination(value: string | undefined, fallback: number, max: number): number {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  return Math.max(1, Math.min(max, Number(value)));
}

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateReservationDto) {
    return this.prisma.$transaction(async (tx) => {
      const book = await tx.book.findUnique({ where: { id: dto.bookId } });
      if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

      const duplicate = await tx.reservation.findFirst({
        where: {
          userId,
          bookId: dto.bookId,
          status: { in: [ReservationStatus.WAITING, ReservationStatus.READY] },
        },
      });
      if (duplicate) throw new ConflictException('You already have an active reservation for this book');

      const activeBorrow = await tx.borrowRequest.findFirst({
        where: { userId, bookId: dto.bookId, status: { in: ACTIVE_BORROW_STATUSES } },
      });
      if (activeBorrow) throw new ConflictException('You already have an active borrow request for this book');

      const readyCount = await tx.reservation.count({
        where: { bookId: dto.bookId, status: ReservationStatus.READY },
      });
      if (book.availableCopies - readyCount > 0) {
        throw new BadRequestException('This book is available, request to borrow it instead');
      }

      const reservation = await tx.reservation.create({
        data: { userId, bookId: dto.bookId, status: ReservationStatus.WAITING },
      });
      const ahead = await tx.reservation.count({
        where: {
          bookId: dto.bookId,
          status: ReservationStatus.WAITING,
          id: { lt: reservation.id },
        },
      });
      return { ...reservation, position: ahead + 1 };
    });
  }

  async mine(userId: number) {
    const reservations = await this.prisma.reservation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { book: { select: { id: true, title: true, author: true, coverUrl: true } } },
    });
    return Promise.all(reservations.map(async (reservation) => {
      if (reservation.status !== ReservationStatus.WAITING) return reservation;
      const ahead = await this.prisma.reservation.count({
        where: {
          bookId: reservation.bookId,
          status: ReservationStatus.WAITING,
          id: { lt: reservation.id },
        },
      });
      return { ...reservation, position: ahead + 1 };
    }));
  }

  async cancel(userId: number, id: number) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findFirst({ where: { id, userId } });
      if (!reservation) throw new NotFoundException('Reservation not found');
      if (
        reservation.status !== ReservationStatus.WAITING &&
        reservation.status !== ReservationStatus.READY
      ) {
        throw new ConflictException('Only waiting or ready reservations can be cancelled');
      }
      const changed = await tx.reservation.updateMany({
        where: { id, userId, status: reservation.status },
        data: { status: ReservationStatus.CANCELLED },
      });
      if (!changed.count) throw new ConflictException('Reservation has already changed');
      if (reservation.status === ReservationStatus.READY) {
        await this.promoteNext(tx, reservation.bookId);
      }
      return tx.reservation.findUniqueOrThrow({
        where: { id },
        include: { book: { select: { id: true, title: true, author: true, coverUrl: true } } },
      });
    });
  }

  async list(statusValue?: string, bookIdValue?: string, pageValue?: string, limitValue?: string) {
    const where: Prisma.ReservationWhereInput = {};
    if (statusValue) {
      if (!Object.values(ReservationStatus).includes(statusValue as ReservationStatus)) {
        throw new BadRequestException('Invalid reservation status');
      }
      where.status = statusValue as ReservationStatus;
    }
    if (bookIdValue !== undefined) {
      const bookId = Number(bookIdValue);
      if (!Number.isInteger(bookId) || bookId < 1) throw new BadRequestException('bookId must be an integer');
      where.bookId = bookId;
    }
    const page = pagination(pageValue, 1, Number.MAX_SAFE_INTEGER);
    const limit = pagination(limitValue, 10, 100);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.reservation.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          book: { select: { id: true, title: true } },
        },
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async promoteNext(tx: Prisma.TransactionClient, bookId: number): Promise<void> {
    while (true) {
      const book = await tx.book.findUnique({ where: { id: bookId }, select: { availableCopies: true } });
      if (!book) return;
      const readyCount = await tx.reservation.count({
        where: { bookId, status: ReservationStatus.READY },
      });
      if (book.availableCopies - readyCount <= 0) return;

      const next = await tx.reservation.findFirst({
        where: { bookId, status: ReservationStatus.WAITING },
        orderBy: { id: 'asc' },
      });
      if (!next) return;
      const promoted = await tx.reservation.updateMany({
        where: { id: next.id, status: ReservationStatus.WAITING },
        data: { status: ReservationStatus.READY, readyAt: new Date() },
      });
      if (!promoted.count) continue;
    }
  }
}
