import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', default: 'user' })
  role: 'user' | 'pt';

  @Column({ type: 'varchar', nullable: true })
  avatar: string | null;

  @Column({ type: 'float', nullable: true })
  height: number | null;

  @Column({ type: 'float', nullable: true })
  weight: number | null;

  @Column({ type: 'integer', nullable: true })
  age: number | null;

  @Column({ type: 'varchar', nullable: true })
  biologicalSex: 'male' | 'female' | 'other' | null;

  @Column({ type: 'varchar', nullable: true })
  goal: string | null;

  @Column({ type: 'varchar', nullable: true })
  level: string | null;

  @Column({ type: 'varchar', nullable: true })
  schedule: string | null;

  @Column({ default: false })
  premium: boolean;

  @Column({ type: 'integer', nullable: true })
  ptId: number | null;

  @Column({ type: 'varchar', nullable: true })
  refreshToken: string | null;

  @Column({ type: 'varchar', default: 'public' })
  privacy: string;

  @Column({ default: 0 })
  xp: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
