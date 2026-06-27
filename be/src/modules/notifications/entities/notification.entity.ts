import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'varchar' })
  message: string;

  @Column({ default: false })
  read: boolean;

  @Column({ type: 'varchar', nullable: true })
  link: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
