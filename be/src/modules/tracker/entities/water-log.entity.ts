import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('water_logs')
export class WaterLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'integer' })
  amount: number;

  @Column({ type: 'integer', default: 2000 })
  goal: number;

  @CreateDateColumn()
  createdAt: Date;
}
