import { Entity, Column, OneToMany, ManyToOne, JoinColumn, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm'

@Entity('did')
export class Did {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('varchar')
  value!: string

  @Column()
  status!: 'active' | 'deactivated'

  @OneToMany('DidDidDocument', 'did')
  dids!: any[]

  @ManyToOne('Participant', 'dids', {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'participant_id'})
  participant_id!: any

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
