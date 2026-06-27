import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { Food } from './food.entity';

@Entity('meal_logs')
export class MealLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  date: string;

  @Column({ type: 'varchar' })
  mealType: string;

  @Column({ type: 'varchar', nullable: true })
  photoUrl: string | null;

  @Column({ type: 'nvarchar', nullable: true })
  note: string | null;

  @Column({ type: 'float', default: 0 })
  totalCalories: number;

  @Column({ type: 'float', nullable: true })
  protein: number | null;

  @Column({ type: 'float', nullable: true })
  carbs: number | null;

  @Column({ type: 'float', nullable: true })
  fat: number | null;

  @OneToMany(() => Food, (food) => food.mealLog, { cascade: true, eager: true })
  @JoinColumn()
  foods: Food[];

  @CreateDateColumn()
  createdAt: Date;
}
