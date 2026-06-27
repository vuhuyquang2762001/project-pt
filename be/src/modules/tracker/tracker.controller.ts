import {
  Controller, Get, Post, Delete, Body, Param, Query,
  UseGuards, ParseIntPipe,
} from '@nestjs/common';
import { TrackerService } from './tracker.service';
import { WaterLogDto } from './dto/water-log.dto';
import { SleepLogDto } from './dto/sleep-log.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/tracker')
@UseGuards(JwtAuthGuard)
export class TrackerController {
  constructor(private trackerService: TrackerService) {}

  @Post('water')
  createWater(@CurrentUser('id') userId: number, @Body() dto: WaterLogDto) {
    return this.trackerService.createWater(userId, dto);
  }

  @Get('water')
  getWater(@CurrentUser('id') userId: number, @Query('date') date?: string) {
    return this.trackerService.getWater(userId, date);
  }

  @Delete('water/:id')
  deleteWater(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.trackerService.deleteWater(userId, id);
  }

  @Post('sleep')
  createSleep(@CurrentUser('id') userId: number, @Body() dto: SleepLogDto) {
    return this.trackerService.createSleep(userId, dto);
  }

  @Get('sleep')
  getSleep(@CurrentUser('id') userId: number, @Query('date') date?: string) {
    return this.trackerService.getSleep(userId, date);
  }

  @Delete('sleep/:id')
  deleteSleep(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.trackerService.deleteSleep(userId, id);
  }
}
