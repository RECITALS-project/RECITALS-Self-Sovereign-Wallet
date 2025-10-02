import { Entity, Column, OneToMany, ManyToOne, JoinColumn, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { Participant } from './Participant';
import { DidDidDocument } from './DidDidDocument';

@Entity('did')
export class Did {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('varchar')
  did!: string

  // @ManyToOne(() => DidDocument, didDocument => didDocument.dids, {
  //   onDelete: 'CASCADE'
  // })
  // @JoinColumn({name: 'did_document_id'})
  // didDocument!: DidDocument

  @OneToMany(() => DidDidDocument, did => did.did)
  dids!: DidDidDocument[]

  @ManyToOne(() => Participant, participant => participant.id, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'participant_id'})
  participant!: Participant

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
