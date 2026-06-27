import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private notificationsRepository: Repository<Notification>,
  ) {}

  async findAll(userId: number, unreadOnly = false) {
    const where: any = { userId };
    if (unreadOnly) where.read = false;

    const data = await this.notificationsRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 50,
    });

    const unreadCount = await this.notificationsRepository.count({
      where: { userId, read: false },
    });

    return { data, unreadCount };
  }

  async markRead(userId: number, id: number) {
    await this.notificationsRepository.update({ id, userId }, { read: true });
    return { id, read: true };
  }

  async markAllRead(userId: number) {
    await this.notificationsRepository.update({ userId, read: false }, { read: true });
    return { message: 'All notifications marked as read' };
  }

  async create(userId: number, dto: CreateNotificationDto) {
    const notification = this.notificationsRepository.create({
      userId,
      type: dto.type,
      message: dto.message,
      link: dto.link,
    });
    return this.notificationsRepository.save(notification);
  }
}
