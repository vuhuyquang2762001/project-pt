import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { PrivacySettingsDto } from './dto/privacy-settings.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async getPrivacy(userId: number) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    return { privacy: user?.privacy || 'public' };
  }

  async updatePrivacy(userId: number, dto: PrivacySettingsDto) {
    await this.usersRepository.update(userId, { privacy: dto.privacy });
    return { privacy: dto.privacy };
  }

  async getSubscription(userId: number) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    return {
      premium: user?.premium || false,
      features: {
        basic: ['Workout tracking', 'Meal logging', 'Discipline score', 'Water & Sleep tracker'],
        premium: ['AI insights', 'Advanced reports', 'Transformation timeline', 'PT access', 'Priority support'],
      },
    };
  }
}
