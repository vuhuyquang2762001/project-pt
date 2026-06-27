import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { BodyLog } from './entities/body-log.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { BodyLogDto } from './dto/body-log.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(BodyLog)
    private bodyLogRepository: Repository<BodyLog>,
  ) {}

  async getProfile(userId: number) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const { password, refreshToken, ...safe } = user;
    return safe;
  }

  async updateProfile(userId: number, dto: UpdateUserDto) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.usersRepository.update(userId, dto);
    return this.getProfile(userId);
  }

  async createBodyLog(userId: number, dto: BodyLogDto, photoUrl?: string) {
    const log = this.bodyLogRepository.create({
      userId,
      date: dto.date || new Date().toISOString().split('T')[0],
      weight: dto.weight,
      bodyFat: dto.bodyFat,
      photoUrl,
      notes: dto.notes,
    });
    return this.bodyLogRepository.save(log);
  }

  async getBodyLogs(userId: number, limit = 10, offset = 0) {
    const [data, total] = await this.bodyLogRepository.findAndCount({
      where: { userId },
      order: { date: 'DESC' },
      take: limit,
      skip: offset,
    });
    return { data, total };
  }
}
