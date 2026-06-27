import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('sleep_logs')
export class SleepLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'float' })
  hours: number;

  @Column({ type: 'integer' })
  quality: number;

  @Column({ type: 'varchar', nullable: true })
  bedtime: string | null;

  @Column({ type: 'varchar', nullable: true })
  wakeTime: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
