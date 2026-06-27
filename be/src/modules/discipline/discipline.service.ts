import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { Discipline } from './entities/discipline.entity';
import { Achievement } from './entities/achievement.entity';
import { DisciplineScoreService } from './discipline-score.service';

@Injectable()
export class DisciplineService {
  constructor(
    @InjectRepository(Discipline)
    private disciplineRepository: Repository<Discipline>,
    @InjectRepository(Achievement)
    private achievementRepository: Repository<Achievement>,
    private scoreService: DisciplineScoreService,
  ) {}

  async getScore(userId: number, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    let discipline = await this.disciplineRepository.findOne({ where: { userId, date: targetDate } });

    if (!discipline) {
      return this.scoreService.calculateAndSave(userId, targetDate);
    }

    return {
      date: discipline.date,
      score: discipline.score,
      breakdown: {
        workoutScore: discipline.workoutScore,
        calorieScore: discipline.calorieScore,
        sleepScore: discipline.sleepScore,
        waterScore: discipline.waterScore,
        streakScore: Math.min(discipline.streak * 10, 100),
      },
      streak: discipline.streak,
    };
  }

  async getHistory(userId: number, days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const records = await this.disciplineRepository.find({
      where: {
        userId,
        date: MoreThanOrEqual(startDate.toISOString().split('T')[0]),
      },
      order: { date: 'ASC' },
    });

    const scores = records.map((r) => ({ date: r.date, score: r.score }));

    const trend = scores.length >= 2
      ? scores[scores.length - 1].score - scores[0].score
      : 0;

    return {
      data: scores,
      trend: trend > 5 ? 'up' : trend < -5 ? 'down' : 'stable',
      change: trend,
    };
  }

  async getAchievements(userId: number) {
    const data = await this.achievementRepository.find({
      where: { userId },
      order: { unlockedAt: 'DESC' },
    });
    return { data };
  }
}
