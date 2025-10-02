import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm'

@Entity('key')
export class Key {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  did!: string

  @Column('text')
  private_jwk!: string

  @CreateDateColumn()
  created_at!: Date
}