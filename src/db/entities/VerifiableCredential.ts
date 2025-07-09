import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm'

@Entity('verifiable_credentials')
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
  created_at!: Date
}