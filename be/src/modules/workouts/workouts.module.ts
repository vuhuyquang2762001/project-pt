import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';
import { Workout } from './entities/workout.entity';
import { ExerciseLog } from './entities/exercise-log.entity';
import { WeeklyPlanCompletion } from './entities/weekly-plan-completion.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Workout, ExerciseLog, WeeklyPlanCompletion, User])],
  controllers: [WorkoutsController],
  providers: [WorkoutsService],
  exports: [WorkoutsService],
})
export class WorkoutsModule {}
