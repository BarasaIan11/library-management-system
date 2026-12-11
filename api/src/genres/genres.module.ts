import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { GenresController } from './genres.controller.js';
import { GenresService } from './genres.service.js';

@Module({
  imports: [AuthModule],
  controllers: [GenresController],
  providers: [GenresService],
})
export class GenresModule {}
