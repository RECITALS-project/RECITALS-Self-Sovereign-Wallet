import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm'

@Entity('verifiable_credential')
export class VerifiableCredential {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  type!: string

  @Column()
  issuer!: string

  @Column()
  subject!: string

  @Column('text')
  jwt!: string

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}