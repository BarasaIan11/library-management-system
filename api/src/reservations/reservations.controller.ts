import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ReservationsService } from './reservations.service.js';

type AuthenticatedRequest = Request & { user: { userId: number; role: Role } };

@Controller('reservations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateReservationDto) {
    return this.reservations.create(req.user.userId, dto);
  }

  @Get('mine')
  mine(@Req() req: AuthenticatedRequest) {
    return this.reservations.mine(req.user.userId);
  }

  @Patch(':id/cancel')
  cancel(@Req() req: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.reservations.cancel(req.user.userId, id);
  }

  @Get()
  @Roles(Role.LIBRARIAN)
  list(
    @Query('status') status?: string,
    @Query('bookId') bookId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reservations.list(status, bookId, page, limit);
  }
}
