import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { mkdirSync } from 'fs';
import { MealsService } from './meals.service';
import { CreateMealDto } from './dto/create-meal.dto';
import { CreateFoodDto } from './dto/create-food.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('api/meals')
@UseGuards(JwtAuthGuard)
export class MealsController {
  constructor(private mealsService: MealsService) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const target = join(process.cwd(), 'uploads', 'meals');
          mkdirSync(target, { recursive: true });
          cb(null, target);
        },
        filename: (req, file, cb) => {
          const userId = (req as any).user?.id || 'unknown';
          cb(null, `${userId}_${Date.now()}${extname(file.originalname)}`);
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
  create(
    @CurrentUser('id') userId: number,
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: { filename: string },
  ) {
    const dto = parseCreateMealBody(body);
    const photoUrl = file ? `/uploads/meals/${file.filename}` : undefined;
    return this.mealsService.create(userId, dto, photoUrl);
  }

  @Get()
  findAll(
    @CurrentUser('id') userId: number,
    @Query('date') date?: string,
    @Query('mealType') mealType?: string,
  ) {
    return this.mealsService.findAll(userId, date, mealType);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.mealsService.findOne(userId, id);
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.mealsService.remove(userId, id);
  }

  @Get('foods/search')
  searchFoods(@Query('q') query: string) {
    return this.mealsService.searchFoods(query || '');
  }

  @Post('foods')
  createFood(@Body() dto: CreateFoodDto) {
    return this.mealsService.createFood(dto);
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
