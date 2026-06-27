import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { MealLog } from './entities/meal-log.entity';
import { Food } from './entities/food.entity';
import { CreateMealDto } from './dto/create-meal.dto';
import { CreateFoodDto } from './dto/create-food.dto';

@Injectable()
export class MealsService {
  constructor(
    @InjectRepository(MealLog)
    private mealsRepository: Repository<MealLog>,
    @InjectRepository(Food)
    private foodsRepository: Repository<Food>,
  ) {}

  async create(userId: number, dto: CreateMealDto, photoUrl?: string) {
    const totalCalories = (dto.foods || []).reduce((sum, f) => sum + f.calories, 0);
    const protein = (dto.foods || []).reduce((sum, f) => sum + (f.protein || 0), 0);
    const carbs = (dto.foods || []).reduce((sum, f) => sum + (f.carbs || 0), 0);
    const fat = (dto.foods || []).reduce((sum, f) => sum + (f.fat || 0), 0);

    const meal = this.mealsRepository.create({
      userId,
      date: dto.date || new Date().toISOString().split('T')[0],
      mealType: dto.mealType,
      photoUrl: photoUrl || null,
      note: dto.note?.trim() || null,
      totalCalories,
      protein,
      carbs,
      fat,
      foods: dto.foods || [],
    });
    return this.mealsRepository.save(meal);
  }

  async findAll(userId: number, date?: string, mealType?: string) {
    const where: any = { userId };
    if (date) where.date = date;
    if (mealType) where.mealType = mealType;

    return this.mealsRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(userId: number, id: number) {
    const meal = await this.mealsRepository.findOne({ where: { id, userId } });
    if (!meal) throw new NotFoundException('Meal not found');
    return meal;
  }

  async remove(userId: number, id: number) {
    const meal = await this.findOne(userId, id);
    await this.mealsRepository.remove(meal);
    return { message: 'Meal deleted' };
  }

  async searchFoods(query: string) {
    return this.foodsRepository.find({
      where: [
        { name: Like(`%${query}%`) },
        { barcode: query },
      ],
      take: 20,
    });
  }

  async createFood(dto: CreateFoodDto) {
    const food = this.foodsRepository.create(dto);
    return this.foodsRepository.save(food);
  }
}
