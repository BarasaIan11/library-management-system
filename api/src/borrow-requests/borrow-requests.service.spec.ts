import { Test, type TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReservationsService } from '../reservations/reservations.service.js';
import { BorrowRequestsService } from './borrow-requests.service.js';

describe('BorrowRequestsService lifecycle', () => {
  let service: BorrowRequestsService;
  let prisma: any;
  let tx: any;
  let reservations: { promoteNext: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    tx = {
      borrowRequest: { findUnique: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
      book: { update: vi.fn() },
    };
    prisma = { $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)) };
    reservations = { promoteNext: vi.fn().mockResolvedValue(undefined) };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BorrowRequestsService,
        { provide: PrismaService, useValue: prisma },
        { provide: ReservationsService, useValue: reservations },
      ],
    }).compile();
    service = module.get(BorrowRequestsService);
  });

  afterEach(() => vi.useRealTimers());

  it('rejects an invalid status transition', async () => {
    tx.borrowRequest.findUnique.mockResolvedValue({ id: 1, status: BorrowStatus.RETURNED });
    await expect(service.update(1, { status: BorrowStatus.APPROVED })).rejects.toBeInstanceOf(ConflictException);
    expect(tx.borrowRequest.updateMany).not.toHaveBeenCalled();
  });

  it('calculates a late fine and uses the server clock when returning', async () => {
    const now = new Date('2026-01-04T12:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    tx.borrowRequest.findUnique.mockResolvedValue({
      id: 1,
      status: BorrowStatus.BORROWED,
      bookId: 7,
      dueDate: new Date('2026-01-01T12:00:00.000Z'),
    });
    tx.borrowRequest.updateMany.mockResolvedValue({ count: 1 });
    tx.borrowRequest.findUniqueOrThrow.mockResolvedValue({ id: 1, status: BorrowStatus.RETURNED });

    await service.update(1, { status: BorrowStatus.RETURNED });

    const update = tx.borrowRequest.updateMany.mock.calls[0][0];
    expect(update.data.returnDate).toEqual(now);
    expect(update.data.fineAmount).toBeGreaterThan(0);
    expect(tx.book.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { availableCopies: { increment: 1 } },
    });
    expect(reservations.promoteNext).toHaveBeenCalledWith(tx, 7);
  });
});
