// db/entities/Identity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm'

@Entity('identities')
export class Identity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ unique: true })
  did!: string

  @Column()
  alias!: string

  @Column()
  role!: 'issuer' | 'holder' | 'verifier'

  @CreateDateColumn()
  created_at!: Date
}