import { Controller, Get, NotFoundException, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UsersService } from './users.service.js';

type AuthenticatedRequest = Request & {
  user: { userId: number };
};

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  async profile(@Req() request: AuthenticatedRequest) {
    const user = await this.usersService.findProfile(request.user.userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
