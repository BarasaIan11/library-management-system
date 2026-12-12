import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, type TestingModule } from '@nestjs/testing';
import { Role } from '@prisma/client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Library API authorization and validation (e2e)', () => {
  let app: INestApplication<App>;
  let patronToken: string;
  let librarianToken: string;
  const prisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-only-library-secret';
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).overrideProvider(PrismaService).useValue(prisma).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    const jwt = moduleFixture.get(JwtService);
    patronToken = jwt.sign({ sub: 10, role: Role.PATRON });
    librarianToken = jwt.sign({ sub: 20, role: Role.LIBRARIAN });
    await app.init();
  });

  afterEach(async () => app.close());

  it('protects librarian book writes and validates their DTO', async () => {
    await request(app.getHttpServer()).post('/books').send({}).expect(401);
    await request(app.getHttpServer()).post('/books').set('Authorization', `Bearer ${patronToken}`).send({}).expect(403);
    await request(app.getHttpServer()).post('/books').set('Authorization', `Bearer ${librarianToken}`).send({ author: 'Someone' }).expect(400);
  });

  it('protects librarian borrow request routes from patrons', async () => {
    await request(app.getHttpServer()).patch('/borrow-requests/1').set('Authorization', `Bearer ${patronToken}`).send({ status: 'APPROVED' }).expect(403);
    await request(app.getHttpServer()).get('/borrow-requests').set('Authorization', `Bearer ${patronToken}`).expect(403);
  });

  it('requires authentication and validates booking time format', async () => {
    const body = { spaceId: 1, date: '2027-01-20', startTime: '9am', endTime: '10:00' };
    await request(app.getHttpServer()).post('/bookings').send(body).expect(401);
    await request(app.getHttpServer()).post('/bookings').set('Authorization', `Bearer ${patronToken}`).send(body).expect(400);
  });

  it('requires authentication and an integer book ID for reservations', async () => {
    await request(app.getHttpServer()).post('/reservations').send({ bookId: 'not-an-integer' }).expect(401);
    await request(app.getHttpServer()).post('/reservations').set('Authorization', `Bearer ${patronToken}`).send({ bookId: 'not-an-integer' }).expect(400);
  });

  it('does not accept a caller-supplied librarian role during registration', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 45,
      email: data.email,
      name: data.name,
      passwordHash: data.passwordHash,
      role: Role.PATRON,
      createdAt: new Date(),
    }));

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'patron@example.test', name: 'Patron', password: 'secure-pass-123', role: 'LIBRARIAN' })
      .expect(201)
      .expect(({ body }) => expect(body.role).toBe(Role.PATRON));

    expect(prisma.user.create).toHaveBeenCalledTimes(1);
    expect(prisma.user.create.mock.calls[0][0].data).not.toHaveProperty('role');
  });
});
