import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm'

@Entity('challenges')
export class PresentationChallenge {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ unique: true })
  @Index()
  requestId!: string 

  @Column({ unique: true })
  @Index()
  challenge!: string

  @Column()
  domain!: string

  @Column()
  policyName!: string

  @Column({ type: 'text' })
  query!: any

  @Column({ default: false })
  used!: boolean

  @CreateDateColumn()
  created_at!: Date

  @Column()
  expires_at!: Date
}
