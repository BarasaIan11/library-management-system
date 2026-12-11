import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

function dayValue(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException('date must be a valid YYYY-MM-DD date');
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (date < today) throw new BadRequestException('date cannot be in the past');
  return date;
}

function pagination(value: string | undefined, fallback: number, max: number): number {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  return Math.max(1, Math.min(max, Number(value)));
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('endTime must be later than startTime');
    }
    const date = dayValue(dto.date);
    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException('Space not found');
    const overlap = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });
    if (overlap) throw new ConflictException('This space is already booked for that time');
    return this.prisma.booking.create({
      data: { userId, spaceId: dto.spaceId, date, startTime: dto.startTime, endTime: dto.endTime },
      include: { space: true },
    });
  }

  mine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
      include: { space: true },
    });
  }

  async list(
    dateValue?: string,
    spaceIdValue?: string,
    statusValue?: string,
    pageValue?: string,
    limitValue?: string,
  ) {
    const where: Prisma.BookingWhereInput = {};
    if (dateValue) where.date = dayValue(dateValue);
    if (spaceIdValue !== undefined) {
      const spaceId = Number(spaceIdValue);
      if (!Number.isInteger(spaceId) || spaceId < 1) throw new BadRequestException('spaceId must be an integer');
      where.spaceId = spaceId;
    }
    if (statusValue) {
      if (!Object.values(BookingStatus).includes(statusValue as BookingStatus)) {
        throw new BadRequestException('Invalid booking status');
      }
      where.status = statusValue as BookingStatus;
    }
    const page = pagination(pageValue, 1, Number.MAX_SAFE_INTEGER);
    const limit = pagination(limitValue, 10, 100);
    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
        include: {
          space: true,
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async cancel(id: number, userId: number, role: Role) {
    const where = role === Role.LIBRARIAN ? { id } : { id, userId };
    const booking = await this.prisma.booking.findFirst({ where });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException('Only confirmed bookings can be cancelled');
    }
    const updated = await this.prisma.booking.updateMany({
      where: { id, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED },
    });
    if (!updated.count) throw new ConflictException('Booking has already changed');
    return this.prisma.booking.findUniqueOrThrow({ where: { id }, include: { space: true } });
  }
}
