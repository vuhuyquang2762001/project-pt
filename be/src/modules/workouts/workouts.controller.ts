import {
  Controller, Get, Post, Put, Patch, Delete, Body, Param, Query,
  UseGuards, ParseIntPipe,
} from '@nestjs/common';
import { WorkoutsService } from './workouts.service';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { UpdateWeeklyPlanCompletionDto } from './dto/update-weekly-plan-completion.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/workouts')
@UseGuards(JwtAuthGuard)
export class WorkoutsController {
  constructor(private workoutsService: WorkoutsService) {}

  @Post()
  create(@CurrentUser('id') userId: number, @Body() dto: CreateWorkoutDto) {
    return this.workoutsService.create(userId, dto);
  }

  @Get()
  findAll(
    @CurrentUser('id') userId: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('date') date?: string,
  ) {
    return this.workoutsService.findAll(userId, page || 1, limit || 10, date);
  }

  @Get('session')
  findSession(@CurrentUser('id') userId: number, @Query('date') date?: string) {
    return this.workoutsService.findSession(userId, date);
  }

  @Get('weekly-plan')
  getWeeklyPlan(@CurrentUser('id') userId: number) {
    return this.workoutsService.getWeeklyPlan(userId);
  }

  @Put('weekly-plan/completions')
  updateWeeklyPlanCompletion(
    @CurrentUser('id') userId: number,
    @Body() dto: UpdateWeeklyPlanCompletionDto,
  ) {
    return this.workoutsService.updateWeeklyPlanCompletion(userId, dto);
  }

  @Get('stats')
  getStats(@CurrentUser('id') userId: number) {
    return this.workoutsService.getStats(userId);
  }

  @Get('analysis')
  getAnalysis(@CurrentUser('id') userId: number) {
    return this.workoutsService.getAnalysis(userId);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.workoutsService.findOne(userId, id);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateWorkoutDto,
  ) {
    return this.workoutsService.update(userId, id, dto);
  }

  @Post(':id/exercises/:exerciseId/sets')
  createExerciseSets(
    @CurrentUser('id') userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Param('exerciseId', ParseIntPipe) exerciseId: number,
  ) {
    return this.workoutsService.createExerciseSets(userId, id, exerciseId);
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.workoutsService.remove(userId, id);
  }

  @Patch(':id/complete')
  markComplete(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.workoutsService.markComplete(userId, id);
  }
}
