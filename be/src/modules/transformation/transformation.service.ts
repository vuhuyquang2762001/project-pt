import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transformation } from './entities/transformation.entity';
import { CreateTransformationDto } from './dto/create-transformation.dto';

@Injectable()
export class TransformationService {
  constructor(
    @InjectRepository(Transformation)
    private transformationRepository: Repository<Transformation>,
  ) {}

  async create(userId: number, dto: CreateTransformationDto, photoUrl?: string) {
    const entry = this.transformationRepository.create({
      userId,
      date: dto.date || new Date().toISOString().split('T')[0],
      photoUrl: photoUrl || '',
      weight: dto.weight,
      bodyFat: dto.bodyFat,
      notes: dto.notes,
    });
    return this.transformationRepository.save(entry);
  }

  async findAll(userId: number) {
    const data = await this.transformationRepository.find({
      where: { userId },
      order: { date: 'DESC' },
    });
    return { data, total: data.length };
  }

  async remove(userId: number, id: number) {
    const entry = await this.transformationRepository.findOne({ where: { id, userId } });
    if (!entry) throw new NotFoundException('Transformation entry not found');
    await this.transformationRepository.remove(entry);
    return { message: 'Transformation entry deleted' };
  }
}
