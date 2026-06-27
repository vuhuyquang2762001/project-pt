import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Workout } from './workout.entity';

export type ExerciseSetRow = {
  set: number;
  previous?: string;
  weight?: number | null;
  reps?: number | null;
  complete?: boolean;
};

@Entity('exercise_logs')
export class ExerciseLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  workoutId: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'integer', default: 0 })
  orderIndex: number;

  @Column({ type: 'integer' })
  sets: number;

  @Column({ type: 'integer' })
  reps: number;

  @Column({ type: 'float', nullable: true })
  weight: number | null;

  @Column({ type: 'integer', nullable: true })
  restTime: number | null;

  @Column({ type: 'simple-json', nullable: true })
  setRows: ExerciseSetRow[] | null;

  @ManyToOne(() => Workout, (workout) => workout.exercises, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workoutId' })
  workout: Workout;
}
