import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm'

@Entity('did_key')
export class DidKey {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  did!: string

  @Column('text', { nullable: true })
  private_jwk?: string | null

  @Column('text', { nullable: true })
  key_ref?: string | null

  @Column('text', { nullable: true })
  public_jwk?: string | null

  @CreateDateColumn()
  created_at!: Date
}