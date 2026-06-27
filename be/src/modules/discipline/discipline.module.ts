import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DisciplineController } from './discipline.controller';
import { DisciplineService } from './discipline.service';
import { DisciplineScoreService } from './discipline-score.service';
import { Discipline } from './entities/discipline.entity';
import { Achievement } from './entities/achievement.entity';
import { User } from '../users/entities/user.entity';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { WaterLog } from '../tracker/entities/water-log.entity';
import { SleepLog } from '../tracker/entities/sleep-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Discipline, Achievement, User, Workout, MealLog, WaterLog, SleepLog]),
  ],
  controllers: [DisciplineController],
  providers: [DisciplineService, DisciplineScoreService],
  exports: [DisciplineService, DisciplineScoreService],
})
export class DisciplineModule {}
