// db/entities/Identity.ts
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm'
import { Did } from './Did.js';
// Can refer to a DID subject and/or a DID controller
@Entity('participant')
export class Participant {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('varchar', { unique: true })
  title!: string;

  @Column()
  role!: 'issuer' | 'holder' | 'verifier'

  @OneToMany(() => Did, did => did.participant_id)
  dids!: Did[]

  @CreateDateColumn()
  created_at!: Date;
  
  @UpdateDateColumn()
  updated_at!: Date;
}