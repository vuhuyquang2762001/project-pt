import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DisciplineService } from './discipline.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/discipline')
@UseGuards(JwtAuthGuard)
export class DisciplineController {
  constructor(private disciplineService: DisciplineService) {}

  @Get('score')
  getScore(@CurrentUser('id') userId: number, @Query('date') date?: string) {
    return this.disciplineService.getScore(userId, date);
  }

  @Get('history')
  getHistory(
    @CurrentUser('id') userId: number,
    @Query('days') days?: number,
  ) {
    return this.disciplineService.getHistory(userId, days || 7);
  }

  @Get('achievements')
  getAchievements(@CurrentUser('id') userId: number) {
    return this.disciplineService.getAchievements(userId);
  }
}
