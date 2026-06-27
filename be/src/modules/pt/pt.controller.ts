import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { PtService } from './pt.service';
import { AddClientDto } from './dto/add-client.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { CreateWorkoutDto } from '../workouts/dto/create-workout.dto';
import { CreateMealDto } from '../meals/dto/create-meal.dto';
import { CreateFoodDto } from '../meals/dto/create-food.dto';
import { WaterLogDto } from '../tracker/dto/water-log.dto';
import { SleepLogDto } from '../tracker/dto/sleep-log.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/pt')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('pt')
export class PtController {
  constructor(private ptService: PtService) {}

  @Get('clients')
  getClients(@CurrentUser('id') ptId: number) {
    return this.ptService.getClients(ptId);
  }

  @Get('invitations/sent')
  getSentInvitations(@CurrentUser('id') ptId: number) {
    return this.ptService.getSentInvitations(ptId);
  }

  @Post('clients')
  addClient(@CurrentUser('id') ptId: number, @Body() dto: AddClientDto) {
    return this.ptService.addClient(ptId, dto.email);
  }

  @Delete('clients/:id')
  removeClient(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
  ) {
    return this.ptService.removeClient(ptId, clientId);
  }

  @Get('clients/:id')
  getClientDetail(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
  ) {
    return this.ptService.getClientDetail(ptId, clientId);
  }

  @Get('clients/:id/report')
  getClientReport(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
  ) {
    return this.ptService.getClientReport(ptId, clientId);
  }

  @Get('clients/:id/dashboard')
  getClientDashboard(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
  ) {
    return this.ptService.getClientDashboard(ptId, clientId);
  }

  @Get('clients/:id/meals')
  getClientMeals(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Query('date') date?: string,
    @Query('mealType') mealType?: string,
  ) {
    return this.ptService.getClientMeals(ptId, clientId, date, mealType);
  }

  @Post('clients/:id/meals')
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const target = join(process.cwd(), 'uploads', 'meals');
          mkdirSync(target, { recursive: true });
          cb(null, target);
        },
        filename: (req, file, cb) => {
          const ptId = (req as any).user?.id || 'unknown';
          cb(null, `pt_${ptId}_${Date.now()}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/^image\/(jpg|jpeg|png|webp)$/)) {
          cb(new Error('Only image files are allowed'), false);
          return;
        }

        cb(null, true);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  createClientMeal(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: { filename: string },
  ) {
    const dto = parseCreateMealBody(body);
    const photoUrl = file ? `/uploads/meals/${file.filename}` : undefined;
    return this.ptService.createClientMeal(ptId, clientId, dto, photoUrl);
  }

  @Delete('clients/:id/meals/:mealId')
  removeClientMeal(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('mealId', ParseIntPipe) mealId: number,
  ) {
    return this.ptService.removeClientMeal(ptId, clientId, mealId);
  }

  @Get('clients/:id/tracker/water')
  getClientWater(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Query('date') date?: string,
  ) {
    return this.ptService.getClientWater(ptId, clientId, date);
  }

  @Post('clients/:id/tracker/water')
  createClientWater(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Body() dto: WaterLogDto,
  ) {
    return this.ptService.createClientWater(ptId, clientId, dto);
  }

  @Delete('clients/:id/tracker/water/:waterLogId')
  deleteClientWater(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('waterLogId', ParseIntPipe) waterLogId: number,
  ) {
    return this.ptService.deleteClientWater(ptId, clientId, waterLogId);
  }

  @Get('clients/:id/tracker/sleep')
  getClientSleep(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Query('date') date?: string,
  ) {
    return this.ptService.getClientSleep(ptId, clientId, date);
  }

  @Post('clients/:id/tracker/sleep')
  createClientSleep(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Body() dto: SleepLogDto,
  ) {
    return this.ptService.createClientSleep(ptId, clientId, dto);
  }

  @Delete('clients/:id/tracker/sleep/:sleepLogId')
  deleteClientSleep(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('sleepLogId', ParseIntPipe) sleepLogId: number,
  ) {
    return this.ptService.deleteClientSleep(ptId, clientId, sleepLogId);
  }

  @Get('clients/:id/workouts/session')
  getClientWorkoutSession(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
  ) {
    return this.ptService.getClientWorkoutSession(ptId, clientId);
  }

  @Post('clients/:id/workouts')
  createClientWorkout(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Body() dto: CreateWorkoutDto,
  ) {
    return this.ptService.createClientWorkout(ptId, clientId, dto);
  }

  @Put('clients/:id/workouts/:workoutId')
  updateClientWorkout(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('workoutId', ParseIntPipe) workoutId: number,
    @Body() dto: CreateWorkoutDto,
  ) {
    return this.ptService.updateClientWorkout(ptId, clientId, workoutId, dto);
  }

  @Post('clients/:id/workouts/:workoutId/exercises/:exerciseId/sets')
  createClientWorkoutExerciseSets(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('workoutId', ParseIntPipe) workoutId: number,
    @Param('exerciseId', ParseIntPipe) exerciseId: number,
  ) {
    return this.ptService.createClientWorkoutExerciseSets(ptId, clientId, workoutId, exerciseId);
  }

  @Delete('clients/:id/workouts/:workoutId')
  removeClientWorkout(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Param('workoutId', ParseIntPipe) workoutId: number,
  ) {
    return this.ptService.removeClientWorkout(ptId, clientId, workoutId);
  }

  @Post('clients/:id/feedback')
  sendFeedback(
    @CurrentUser('id') ptId: number,
    @Param('id', ParseIntPipe) clientId: number,
    @Body() dto: FeedbackDto,
  ) {
    return this.ptService.sendFeedback(ptId, clientId, dto.message);
  }
}

function parseCreateMealBody(body: Record<string, unknown>): CreateMealDto {
  const mealType = typeof body.mealType === 'string' ? body.mealType.trim() : '';
  const date = typeof body.date === 'string' && body.date.trim() ? body.date.trim() : undefined;
  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim() : undefined;
  const foods = parseFoods(body.foods);

  if (!mealType) {
    throw new BadRequestException('mealType is required');
  }

  if (foods.length === 0) {
    throw new BadRequestException('At least one food item is required');
  }

  return { mealType, date, note, foods };
}

function parseFoods(input: unknown): CreateFoodDto[] {
  if (typeof input !== 'string') {
    throw new BadRequestException('foods must be provided as JSON string');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(input);
  } catch {
    throw new BadRequestException('foods JSON is invalid');
  }

  if (!Array.isArray(parsed)) {
    throw new BadRequestException('foods must be an array');
  }

  return parsed.map((item, index) => {
    const candidate = item as Record<string, unknown>;
    const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';

    if (!name) {
      throw new BadRequestException(`foods[${index}].name is required`);
    }

    return {
      name,
      servingSize: typeof candidate.servingSize === 'string' && candidate.servingSize.trim() ? candidate.servingSize.trim() : undefined,
      calories: toNumber(candidate.calories, `foods[${index}].calories`),
      protein: toOptionalNumber(candidate.protein),
      carbs: toOptionalNumber(candidate.carbs),
      fat: toOptionalNumber(candidate.fat),
      barcode: typeof candidate.barcode === 'string' && candidate.barcode.trim() ? candidate.barcode.trim() : undefined,
    };
  });
}

function toNumber(value: unknown, field: string) {
  const next = Number(value);

  if (!Number.isFinite(next)) {
    throw new BadRequestException(`${field} must be a valid number`);
  }

  return next;
}

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const next = Number(value);
  return Number.isFinite(next) ? next : undefined;
}
