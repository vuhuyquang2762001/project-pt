import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('pt_clients')
export class PTClient {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  ptId: number;

  @Column({ type: 'integer', unique: true })
  clientId: number;

  @Column({ type: 'varchar', default: 'active' })
  status: string;

  @Column({ type: 'varchar', nullable: true })
  startDate: string | null;

  @Column({ type: 'varchar', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
