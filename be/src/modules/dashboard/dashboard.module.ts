import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { DisciplineModule } from '../discipline/discipline.module';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { WaterLog } from '../tracker/entities/water-log.entity';
import { SleepLog } from '../tracker/entities/sleep-log.entity';
import { Discipline } from '../discipline/entities/discipline.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Workout, MealLog, WaterLog, SleepLog, Discipline]),
    DisciplineModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
