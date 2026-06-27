import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PtController } from './pt.controller';
import { InvitationsController } from './invitations.controller';
import { PtService } from './pt.service';
import { PTClient } from './entities/pt-client.entity';
import { User } from '../users/entities/user.entity';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { Discipline } from '../discipline/entities/discipline.entity';
import { DashboardModule } from '../dashboard/dashboard.module';
import { WorkoutsModule } from '../workouts/workouts.module';
import { MealsModule } from '../meals/meals.module';
import { TrackerModule } from '../tracker/tracker.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TypeOrmModule.forFeature([PTClient, User, Workout, MealLog, Discipline]), DashboardModule, WorkoutsModule, MealsModule, TrackerModule, NotificationsModule],
  controllers: [PtController, InvitationsController],
  providers: [PtService],
  exports: [PtService],
})
export class PtModule {}
