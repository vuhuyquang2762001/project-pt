import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('disciplines')
export class Discipline {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'integer' })
  score: number;

  @Column({ type: 'integer' })
  workoutScore: number;

  @Column({ type: 'integer' })
  calorieScore: number;

  @Column({ type: 'integer' })
  sleepScore: number;

  @Column({ type: 'integer' })
  waterScore: number;

  @Column({ type: 'integer' })
  streak: number;

  @CreateDateColumn()
  createdAt: Date;
}
