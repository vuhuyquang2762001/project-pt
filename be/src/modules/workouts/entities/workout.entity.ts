import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { ExerciseLog } from './exercise-log.entity';

@Entity('workouts')
export class Workout {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'integer' })
  duration: number;

  @Column({ type: 'float', nullable: true })
  calories: number | null;

  @Column({ type: 'varchar', nullable: true })
  notes: string | null;

  @Column({ default: false })
  completed: boolean;

  @OneToMany(() => ExerciseLog, (exercise) => exercise.workout, { cascade: true, eager: true })
  @JoinColumn()
  exercises: ExerciseLog[];

  @CreateDateColumn()
  createdAt: Date;
}
