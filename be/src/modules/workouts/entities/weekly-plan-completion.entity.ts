import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('weekly_plan_completions')
@Index(['userId', 'date', 'exerciseName'], { unique: true })
export class WeeklyPlanCompletion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'varchar' })
  exerciseName: string;

  @CreateDateColumn()
  createdAt: Date;
}
