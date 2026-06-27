import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('achievements')
export class Achievement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'integer', default: 0 })
  xp: number;

  @Column({ type: 'varchar', nullable: true })
  badge: string | null;

  @Column({ type: 'integer', default: 0 })
  progress: number;

  @CreateDateColumn()
  unlockedAt: Date;
}
