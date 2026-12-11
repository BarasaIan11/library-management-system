import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

function rethrowBookError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictException('A book with this ISBN already exists');
    }
    if (error.code === 'P2003') {
      throw new ConflictException('Cannot delete a book that has borrow history');
    }
    if (error.code === 'P2025') {
      throw new NotFoundException('Book not found');
    }
  }
  throw error;
}

function paginationValue(value: string | undefined, fallback: number, min: number, max: number) {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    genreId?: string,
    search?: string,
    pageValue?: string,
    limitValue?: string,
    sortBy?: string,
    order?: string,
  ) {
    const where: Prisma.BookWhereInput = {};
    if (genreId !== undefined && genreId !== '') {
      const parsedGenreId = Number(genreId);
      if (!Number.isInteger(parsedGenreId)) {
        throw new BadRequestException('genreId must be an integer');
      }
      where.genreId = parsedGenreId;
    }
    if (search !== undefined && search.trim() !== '') {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
      ];
    }

    const page = paginationValue(pageValue, 1, 1, Number.MAX_SAFE_INTEGER);
    const limit = paginationValue(limitValue, 10, 1, 100);
    const skip = (page - 1) * limit;
    const sortField = sortBy === 'title' || sortBy === 'author' ? sortBy : 'id';
    const sortDirection: Prisma.SortOrder = order === 'desc' ? 'desc' : 'asc';
    const orderBy: Prisma.BookOrderByWithRelationInput = { [sortField]: sortDirection };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { genre: true },
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: { genre: true },
    });
    if (!book) {
      throw new NotFoundException(`Book ${id} not found`);
    }
    return book;
  }

  async create(dto: CreateBookDto) {
    const genre = await this.prisma.genre.findUnique({ where: { id: dto.genreId } });
    if (!genre) {
      throw new NotFoundException(`Genre ${dto.genreId} not found`);
    }

    try {
      return await this.prisma.book.create({
        data: { ...dto, availableCopies: dto.totalCopies },
        include: { genre: true },
      });
    } catch (error) {
      rethrowBookError(error);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    const existing = await this.prisma.book.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Book ${id} not found`);
    }

    if (dto.genreId !== undefined) {
      const genre = await this.prisma.genre.findUnique({ where: { id: dto.genreId } });
      if (!genre) {
        throw new NotFoundException(`Genre ${dto.genreId} not found`);
      }
    }

    const data: UpdateBookDto & { availableCopies?: number } = { ...dto };
    if (dto.totalCopies !== undefined) {
      const adjustedAvailable = existing.availableCopies + dto.totalCopies - existing.totalCopies;
      data.availableCopies = Math.max(0, Math.min(dto.totalCopies, adjustedAvailable));
    }

    try {
      return await this.prisma.book.update({
        where: { id },
        data,
        include: { genre: true },
      });
    } catch (error) {
      rethrowBookError(error);
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.book.delete({ where: { id } });
    } catch (error) {
      rethrowBookError(error);
    }
  }
}
