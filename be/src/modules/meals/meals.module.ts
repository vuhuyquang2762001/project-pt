import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MealsController } from './meals.controller';
import { MealsService } from './meals.service';
import { MealLog } from './entities/meal-log.entity';
import { Food } from './entities/food.entity';

@Module({
  imports: [TypeOrmModule.forFeature([MealLog, Food])],
  controllers: [MealsController],
  providers: [MealsService],
  exports: [MealsService],
})
export class MealsModule {}
