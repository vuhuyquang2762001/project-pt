import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrackerController } from './tracker.controller';
import { TrackerService } from './tracker.service';
import { WaterLog } from './entities/water-log.entity';
import { SleepLog } from './entities/sleep-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WaterLog, SleepLog])],
  controllers: [TrackerController],
  providers: [TrackerService],
  exports: [TrackerService],
})
export class TrackerModule {}
