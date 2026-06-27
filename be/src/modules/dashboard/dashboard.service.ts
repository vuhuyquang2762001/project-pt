import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { WaterLog } from '../tracker/entities/water-log.entity';
import { SleepLog } from '../tracker/entities/sleep-log.entity';
import { Discipline } from '../discipline/entities/discipline.entity';
import { DisciplineScoreService } from '../discipline/discipline-score.service';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Workout)
    private workoutsRepository: Repository<Workout>,
    @InjectRepository(MealLog)
    private mealsRepository: Repository<MealLog>,
    @InjectRepository(WaterLog)
    private waterRepository: Repository<WaterLog>,
    @InjectRepository(SleepLog)
    private sleepRepository: Repository<SleepLog>,
    @InjectRepository(Discipline)
    private disciplineRepository: Repository<Discipline>,
    private scoreService: DisciplineScoreService,
  ) {}

  async getDashboard(userId: number) {
    return this.buildDashboard(userId);
  }

  async getDashboardForUser(userId: number) {
    return this.buildDashboard(userId);
  }

  private async buildDashboard(userId: number) {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];

    const discipline = await this.scoreService.calculateAndSave(userId, today);

    const workout = await this.workoutsRepository.findOne({
      where: { userId, date: today },
      relations: { exercises: true },
    });

    const meals = await this.mealsRepository.find({ where: { userId, date: today } });
    const totalCalories = meals.reduce((sum, m) => sum + m.totalCalories, 0);

    const waterLogs = await this.waterRepository.find({ where: { userId, date: today } });
    const totalWater = waterLogs.reduce((sum, w) => sum + w.amount, 0);
    const waterGoal = waterLogs.length > 0 ? waterLogs[0].goal : 2000;

    const sleepLogs = await this.sleepRepository.find({ where: { userId, date: today } });
    const sleep = sleepLogs.length > 0 ? sleepLogs[0] : null;

    const yesterdayData = await this.disciplineRepository.findOne({
      where: { userId, date: yesterday },
    });

    const insights = this.generateInsights(
      discipline.score,
      yesterdayData?.score,
      workout?.completed,
      meals.length,
      totalWater,
      waterGoal,
      sleep?.hours,
    );

    const weekWorkouts = await this.workoutsRepository.find({
      where: { userId, date: Between(weekAgo, today) },
      relations: { exercises: true },
      order: { date: 'ASC' },
    });
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const workoutDays = weekWorkouts.map((w) => {
      const day = dayLabels[new Date(w.date).getDay()];
      return {
        day,
        title: w.notes || `Buổi tập ${day}`,
        duration: `${w.duration} phút`,
        tag: w.exercises?.map((e) => e.name).join(', ') || '',
      };
    });

    const challengeCards: { title: string; note: string }[] = [];
    if (totalWater < waterGoal) {
      challengeCards.push({ title: 'Uống đủ nước', note: `Đạt mục tiêu ${waterGoal}ml nước mỗi ngày.` });
    }
    if (!sleep || sleep.hours < 7) {
      challengeCards.push({ title: 'Ngủ đủ giấc', note: 'Duy trì 7-9 tiếng ngủ mỗi đêm để phục hồi tối ưu.' });
    }
    if (!workout?.completed) {
      challengeCards.push({ title: 'Hoàn thành buổi tập', note: 'Không bỏ lỡ buổi tập, giữ vững kỷ luật.' });
    }
    if (meals.length < 2) {
      challengeCards.push({ title: 'Ăn đủ bữa', note: 'Log đủ bữa ăn trong ngày để đảm bảo dinh dưỡng.' });
    }
    if (challengeCards.length === 0) {
      challengeCards.push({ title: 'Duy trì phong độ', note: 'Hôm nay bạn đã làm rất tốt, tiếp tục giữ vững!' });
    }

    const forecastWeeks =
      discipline.score >= 88 ? '10 tuần' : discipline.score >= 76 ? '12 tuần' : '14 tuần';

    return {
      discipline: {
        score: discipline.score,
        ...discipline.breakdown,
        streak: discipline.streak,
      },
      todayWorkout: workout || null,
      todayCalories: {
        consumed: totalCalories,
        goal: 2200,
        remaining: Math.max(0, 2200 - totalCalories),
      },
      todayWater: {
        amount: totalWater,
        goal: waterGoal,
      },
      todaySleep: sleep
        ? { hours: sleep.hours, quality: sleep.quality, bedtime: sleep.bedtime, wakeTime: sleep.wakeTime }
        : null,
      streak: discipline.streak,
      insights,
      workoutDays,
      challengeCards,
      forecastWeeks,
    };
  }

  private generateInsights(
    score: number,
    prevScore: number | undefined,
    workoutCompleted: boolean | undefined,
    mealCount: number,
    waterAmount: number,
    waterGoal: number,
    sleepHours: number | undefined,
  ) {
    const insights: { type: string; message: string }[] = [];

    if (prevScore !== undefined && score > prevScore + 10) {
      insights.push({ type: 'positive', message: `Hôm nay bạn đã cải thiện ${score - prevScore} điểm so với hôm qua!` });
    } else if (prevScore !== undefined && score < prevScore - 10) {
      insights.push({ type: 'warning', message: `Điểm kỷ luật giảm ${prevScore - score} điểm so với hôm qua` });
    }

    if (!workoutCompleted) {
      insights.push({ type: 'reminder', message: 'Bạn chưa hoàn thành workout hôm nay' });
    }

    if (mealCount < 2) {
      insights.push({ type: 'suggestion', message: 'Hãy nhớ log đủ bữa ăn trong ngày' });
    }

    if (waterAmount < waterGoal * 0.5) {
      insights.push({ type: 'warning', message: `Bạn mới uống ${waterAmount}ml nước, cố gắng đạt ${waterGoal}ml nhé!` });
    }

    if (sleepHours !== undefined && (sleepHours < 6 || sleepHours > 10)) {
      insights.push({ type: 'warning', message: `Giấc ngủ ${sleepHours}h chưa đủ, hãy ngủ 7-9h` });
    }

    if (score >= 80) {
      insights.push({ type: 'positive', message: 'Hôm nay bạn đã làm rất tốt! Giữ vững phong độ!' });
    }

    return insights;
  }
}
