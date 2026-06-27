import { Controller, Post, UseGuards } from '@nestjs/common';
import { SeedService } from './seed.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/seed')
@UseGuards(JwtAuthGuard)
export class SeedController {
  constructor(private seedService: SeedService) {}

  @Post('workouts')
  seedWorkouts(@CurrentUser('id') userId: number) {
    return this.seedService.seedWorkouts(userId);
  }
}
