import { Entity, Column, OneToMany, ManyToOne, JoinColumn, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { Participant } from './Participant';
import { DidDidDocument } from './DidDidDocument';

@Entity('did')
export class Did {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('varchar')
  value!: string

  @Column()
  status!: 'active' | 'deactivated'

  @OneToMany(() => DidDidDocument, did => did.did)
  dids!: DidDidDocument[]

  @ManyToOne(() => Participant, (participant) => participant.dids, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'participant_id'})
  participant_id!: Participant

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
