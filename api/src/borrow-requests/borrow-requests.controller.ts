import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  ParseIntPipe,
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
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { BorrowRequestsService } from './borrow-requests.service.js';

type AuthenticatedRequest = Request & { user: { userId: number; role: Role } };

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequests: BorrowRequestsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequests.create(req.user.userId, dto);
  }

  @Get('mine')
  mine(@Req() req: AuthenticatedRequest) {
    return this.borrowRequests.mine(req.user.userId);
  }

  @Patch(':id/cancel')
  cancel(@Req() req: AuthenticatedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.borrowRequests.cancel(req.user.userId, id);
  }

  @Get()
  @Roles(Role.LIBRARIAN)
  list(
    @Query('status') status?: string,
    @Query('userId') userId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.borrowRequests.list(status, userId, page, limit);
  }

  @Get(':id')
  @Roles(Role.LIBRARIAN)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.borrowRequests.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.borrowRequests.update(id, dto);
  }

}
