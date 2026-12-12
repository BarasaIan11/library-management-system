import { Test, type TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { BookingsService } from './bookings.service.js';

describe('BookingsService', () => {
  let service: BookingsService;
  let prisma: any;
  const futureDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const dto = { spaceId: 3, date: futureDate, startTime: '09:00', endTime: '10:00' };

  beforeEach(async () => {
    prisma = {
      space: { findUnique: vi.fn().mockResolvedValue({ id: 3 }) },
      booking: { findFirst: vi.fn(), create: vi.fn().mockResolvedValue({ id: 1 }) },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [BookingsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(BookingsService);
  });

  it('rejects an overlapping booking', async () => {
    prisma.booking.findFirst.mockResolvedValue({ id: 10 });
    await expect(service.create(2, dto)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('allows back-to-back bookings that meet at 10:00', async () => {
    prisma.booking.findFirst.mockResolvedValue(null);
    await service.create(2, { ...dto, startTime: '10:00', endTime: '11:00' });
    expect(prisma.booking.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ startTime: { lt: '11:00' }, endTime: { gt: '10:00' } }),
    }));
    expect(prisma.booking.create).toHaveBeenCalled();
  });

  it('rejects an end time less than or equal to the start', async () => {
    await expect(service.create(2, { ...dto, endTime: '09:00' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.create(2, { ...dto, endTime: '08:59' })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.booking.findFirst).not.toHaveBeenCalled();
  });
});
