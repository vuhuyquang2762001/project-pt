import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { MealLog } from './meal-log.entity';

@Entity('foods')
export class Food {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  mealLogId: number;

  @Column({ type: 'nvarchar' })
  name: string;

  @Column({ type: 'nvarchar', nullable: true })
  servingSize: string | null;

  @Column({ type: 'float' })
  calories: number;

  @Column({ type: 'float', default: 0 })
  protein: number;

  @Column({ type: 'float', default: 0 })
  carbs: number;

  @Column({ type: 'float', default: 0 })
  fat: number;

  @Column({ type: 'varchar', nullable: true })
  barcode: string | null;

  @ManyToOne(() => MealLog, (mealLog) => mealLog.foods, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'mealLogId' })
  mealLog: MealLog;
}
