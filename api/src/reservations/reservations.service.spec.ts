import { Test, type TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BorrowStatus, ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ReservationsService } from './reservations.service.js';

describe('ReservationsService', () => {
  let service: ReservationsService;
  let prisma: any;
  let tx: any;

  beforeEach(async () => {
    tx = {
      book: { findUnique: vi.fn(), update: vi.fn() },
      reservation: {
        findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(),
        findUniqueOrThrow: vi.fn(),
      },
      borrowRequest: { findFirst: vi.fn() },
    };
    prisma = {
      $transaction: vi.fn((callback: (client: any) => unknown) => callback(tx)),
      reservation: { findMany: vi.fn(), count: vi.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReservationsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(ReservationsService);
  });

  it('rejects a duplicate active reservation with 409', async () => {
    tx.book.findUnique.mockResolvedValue({ id: 4, availableCopies: 0 });
    tx.reservation.findFirst.mockResolvedValue({ id: 9, status: ReservationStatus.WAITING });
    await expect(service.create(2, { bookId: 4 })).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects joining when copies are available', async () => {
    tx.book.findUnique.mockResolvedValue({ id: 4, availableCopies: 2 });
    tx.reservation.findFirst.mockResolvedValue(null);
    tx.borrowRequest.findFirst.mockResolvedValue(null);
    tx.reservation.count.mockResolvedValue(0);
    await expect(service.create(2, { bookId: 4 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a WAITING reservation and returns its queue position', async () => {
    tx.book.findUnique.mockResolvedValue({ id: 4, availableCopies: 0 });
    tx.reservation.findFirst.mockResolvedValue(null);
    tx.borrowRequest.findFirst.mockResolvedValue(null);
    tx.reservation.count.mockResolvedValue(0);
    tx.reservation.create.mockResolvedValue({ id: 21, userId: 2, bookId: 4, status: ReservationStatus.WAITING });
    const result = await service.create(2, { bookId: 4 });
    expect(result).toMatchObject({ id: 21, status: ReservationStatus.WAITING, position: 1 });
    expect(tx.reservation.create).toHaveBeenCalled();
  });

  it('promotes oldest reservations first and stops at available capacity', async () => {
    tx.book.findUnique.mockResolvedValue({ availableCopies: 2 });
    tx.reservation.count.mockImplementation(async ({ where }: any) =>
      where.status === ReservationStatus.READY ? tx.reservation.updateMany.mock.calls.length : 0);
    tx.reservation.findFirst
      .mockResolvedValueOnce({ id: 5 })
      .mockResolvedValueOnce({ id: 8 })
      .mockResolvedValueOnce(null);
    tx.reservation.updateMany.mockResolvedValue({ count: 1 });

    await service.promoteNext(tx, 4);
    expect(tx.reservation.updateMany.mock.calls.map(([args]: any[]) => args.where.id)).toEqual([5, 8]);
    expect(tx.reservation.updateMany).toHaveBeenCalledTimes(2);
  });

  it('returns 404 when cancelling another patron reservation', async () => {
    tx.reservation.findFirst.mockResolvedValue(null);
    await expect(service.cancel(2, 18)).rejects.toBeInstanceOf(NotFoundException);
  });
});
