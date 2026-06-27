import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransformationController } from './transformation.controller';
import { TransformationService } from './transformation.service';
import { Transformation } from './entities/transformation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transformation])],
  controllers: [TransformationController],
  providers: [TransformationService],
  exports: [TransformationService],
})
export class TransformationModule {}
