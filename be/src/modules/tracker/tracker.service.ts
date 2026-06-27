import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WaterLog } from './entities/water-log.entity';
import { SleepLog } from './entities/sleep-log.entity';
import { WaterLogDto } from './dto/water-log.dto';
import { SleepLogDto } from './dto/sleep-log.dto';

@Injectable()
export class TrackerService {
  constructor(
    @InjectRepository(WaterLog)
    private waterRepository: Repository<WaterLog>,
    @InjectRepository(SleepLog)
    private sleepRepository: Repository<SleepLog>,
  ) {}

  async createWater(userId: number, dto: WaterLogDto) {
    const targetDate = dto.date || new Date().toISOString().split('T')[0];
    const log = this.waterRepository.create({
      userId,
      date: targetDate,
      amount: dto.amount,
      goal: dto.goal || 2000,
    });
    return this.waterRepository.save(log);
  }

  async getWater(userId: number, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const logs = await this.waterRepository.find({
      where: { userId, date: targetDate },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const total = logs.reduce((sum, l) => sum + l.amount, 0);
    const goal = logs.length > 0 ? logs[0].goal : 2000;
    return { total, goal, logs };
  }

  async deleteWater(userId: number, id: number) {
    const log = await this.waterRepository.findOne({ where: { id, userId } });
    if (!log) throw new NotFoundException('Water log not found');
    await this.waterRepository.remove(log);
    return { message: 'Water log deleted' };
  }

  async createSleep(userId: number, dto: SleepLogDto) {
    const targetDate = dto.date || new Date().toISOString().split('T')[0];
    const existing = await this.sleepRepository.findOne({
      where: { userId, date: targetDate },
      order: { createdAt: 'DESC', id: 'DESC' },
    });

    const log = this.sleepRepository.create({
      id: existing?.id,
      userId,
      date: targetDate,
      hours: dto.hours,
      quality: dto.quality,
      bedtime: dto.bedtime ?? null,
      wakeTime: dto.wakeTime ?? null,
    });

    if (existing) {
      await this.sleepRepository.update(existing.id, {
        hours: log.hours,
        quality: log.quality,
        bedtime: log.bedtime,
        wakeTime: log.wakeTime,
      });

      return this.sleepRepository.findOne({ where: { id: existing.id, userId } });
    }

    return this.sleepRepository.save(log);
  }

  async getSleep(userId: number, date?: string) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const data = await this.sleepRepository.find({
      where: { userId, date: targetDate },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return { data };
  }

  async deleteSleep(userId: number, id: number) {
    const log = await this.sleepRepository.findOne({ where: { id, userId } });
    if (!log) throw new NotFoundException('Sleep log not found');
    await this.sleepRepository.remove(log);
    return { message: 'Sleep log deleted' };
  }
}
