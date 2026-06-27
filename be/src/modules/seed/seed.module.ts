import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Workout } from '../workouts/entities/workout.entity';
import { ExerciseLog } from '../workouts/entities/exercise-log.entity';
import { SeedController } from './seed.controller';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Workout, ExerciseLog])],
  controllers: [SeedController],
  providers: [SeedService],
})
export class SeedModule {}
