import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Discipline } from './entities/discipline.entity';
import { Achievement } from './entities/achievement.entity';
import { User } from '../users/entities/user.entity';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { WaterLog } from '../tracker/entities/water-log.entity';
import { SleepLog } from '../tracker/entities/sleep-log.entity';
import { calculateDisciplineScore } from '../../common/utils/score-calculator';

@Injectable()
export class DisciplineScoreService {
  constructor(
    @InjectRepository(Discipline)
    private disciplineRepository: Repository<Discipline>,
    @InjectRepository(Achievement)
    private achievementRepository: Repository<Achievement>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Workout)
    private workoutsRepository: Repository<Workout>,
    @InjectRepository(MealLog)
    private mealsRepository: Repository<MealLog>,
    @InjectRepository(WaterLog)
    private waterRepository: Repository<WaterLog>,
    @InjectRepository(SleepLog)
    private sleepRepository: Repository<SleepLog>,
  ) {}

  async calculateAndSave(userId: number, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];

    const workout = await this.workoutsRepository.findOne({
      where: { userId, date: targetDate, completed: true },
    });

    const meals = await this.mealsRepository.find({ where: { userId, date: targetDate } });
    const totalCalories = meals.reduce((sum, m) => sum + m.totalCalories, 0);
    const calorieGoal = 2200;

    const waterLogs = await this.waterRepository.find({ where: { userId, date: targetDate } });
    const totalWater = waterLogs.reduce((sum, w) => sum + w.amount, 0);
    const waterGoal = waterLogs.length > 0 ? waterLogs[0].goal : 2000;

    const sleepLogs = await this.sleepRepository.find({ where: { userId, date: targetDate } });
    const sleepHours = sleepLogs.length > 0 ? sleepLogs.reduce((sum, s) => sum + s.hours, 0) / sleepLogs.length : 0;

    const prevDay = await this.disciplineRepository.findOne({
      where: { userId, date: this.getPreviousDate(targetDate) },
    });
    const streak = prevDay?.streak && prevDay.score > 0 ? prevDay.streak + 1 : (workout || totalCalories > 0 || totalWater > 0 || sleepHours > 0 ? 1 : 0);

    const result = calculateDisciplineScore({
      workoutCompleted: !!workout,
      caloriesConsumed: totalCalories,
      caloriesGoal: calorieGoal,
      sleepHours,
      waterAmount: totalWater,
      waterGoal,
      streak,
    });
    const { streakScore: _streakScore, ...persistedBreakdown } = result.breakdown;

    const existing = await this.disciplineRepository.findOne({ where: { userId, date: targetDate } });
    if (existing) {
      await this.disciplineRepository.update(existing.id, {
        ...persistedBreakdown,
        score: result.score,
        streak,
      });
    } else {
      await this.disciplineRepository.save(
        this.disciplineRepository.create({
          userId,
          date: targetDate,
          score: result.score,
          ...persistedBreakdown,
          streak,
        }),
      );
    }

    await this.checkAchievements(userId, streak);
    await this.updateXp(userId, result.score);

    return { date: targetDate, score: result.score, breakdown: result.breakdown, streak };
  }

  private async checkAchievements(userId: number, streak: number) {
    const streakChecks = [
      { days: 7, type: 'streak_7', xp: 200, badge: '7-Day Streak' },
      { days: 30, type: 'streak_30', xp: 1000, badge: '30-Day Streak' },
    ];

    for (const check of streakChecks) {
      if (streak >= check.days) {
        const existing = await this.achievementRepository.findOne({
          where: { userId, type: check.type },
        });
        if (!existing) {
          await this.achievementRepository.save(
            this.achievementRepository.create({
              userId,
              type: check.type,
              xp: check.xp,
              badge: check.badge,
              progress: 100,
            }),
          );
        }
      }
    }

    const workoutCount = await this.workoutsRepository.count({ where: { userId, completed: true } });
    const workoutChecks = [
      { count: 10, type: 'workout_10', xp: 150, badge: '10 Workouts' },
      { count: 50, type: 'workout_50', xp: 500, badge: '50 Workouts' },
    ];

    for (const check of workoutChecks) {
      if (workoutCount >= check.count) {
        const existing = await this.achievementRepository.findOne({
          where: { userId, type: check.type },
        });
        if (!existing) {
          await this.achievementRepository.save(
            this.achievementRepository.create({
              userId,
              type: check.type,
              xp: check.xp,
              badge: check.badge,
              progress: 100,
            }),
          );
        }
      }
    }
  }

  private async updateXp(userId: number, score: number) {
    const xpGain = Math.round(score / 10) + (score >= 80 ? 10 : 0);
    await this.usersRepository.increment({ id: userId }, 'xp', xpGain);
  }

  private getPreviousDate(date: string): string {
    const d = new Date(date);
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }
}
