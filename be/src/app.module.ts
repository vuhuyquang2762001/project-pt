import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { Achievement } from './modules/discipline/entities/achievement.entity';
import { Discipline } from './modules/discipline/entities/discipline.entity';
import { AuthModule } from './modules/auth/auth.module';
import { Food } from './modules/meals/entities/food.entity';
import { MealLog } from './modules/meals/entities/meal-log.entity';
import { Notification } from './modules/notifications/entities/notification.entity';
import { PTClient } from './modules/pt/entities/pt-client.entity';
import { SleepLog } from './modules/tracker/entities/sleep-log.entity';
import { WaterLog } from './modules/tracker/entities/water-log.entity';
import { Transformation } from './modules/transformation/entities/transformation.entity';
import { BodyLog } from './modules/users/entities/body-log.entity';
import { User } from './modules/users/entities/user.entity';
import { ExerciseLog } from './modules/workouts/entities/exercise-log.entity';
import { Workout } from './modules/workouts/entities/workout.entity';
import { WeeklyPlanCompletion } from './modules/workouts/entities/weekly-plan-completion.entity';
import { UsersModule } from './modules/users/users.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';
import { MealsModule } from './modules/meals/meals.module';
import { TrackerModule } from './modules/tracker/tracker.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DisciplineModule } from './modules/discipline/discipline.module';
import { TransformationModule } from './modules/transformation/transformation.module';
import { PtModule } from './modules/pt/pt.module';
import { SeedModule } from './modules/seed/seed.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SettingsModule } from './modules/settings/settings.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mssql',
        host: config.get<string>('DB_HOST'),
        port: 1433,
        database: config.get<string>('DB_NAME'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASSWORD'),
        entities: [
          Achievement,
          BodyLog,
          Discipline,
          ExerciseLog,
          Food,
          MealLog,
          Notification,
          PTClient,
          SleepLog,
          Transformation,
          User,
          WaterLog,
          Workout,
          WeeklyPlanCompletion,
        ],
        synchronize: true,
        extra: {
          trustServerCertificate: true,
        },
      }),
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    AuthModule,
    UsersModule,
    WorkoutsModule,
    MealsModule,
    TrackerModule,
    DashboardModule,
    DisciplineModule,
    TransformationModule,
    PtModule,
    SeedModule,
    NotificationsModule,
    SettingsModule,
  ],
})
export class AppModule {}
