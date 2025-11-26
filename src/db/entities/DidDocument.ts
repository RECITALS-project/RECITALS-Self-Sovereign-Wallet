import { Entity, Column, OneToMany, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm'
import { DidDidDocument } from './DidDidDocument.js'

@Entity('did_document')
export class DidDocument {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('json')
  alsoKnownAs !: JSON

  @Column('json')
  controller !: JSON

  @Column('json')
  verificationMethod !: JSON

  @Column('json')
  authentication !: JSON

  @Column('json')
  assertionMethod !: JSON

  @Column('json')
  keyAgreement !: JSON

  @Column('json')
  capabilityInvocation !: JSON

  @Column('json')
  capabilityDelegation !: JSON

  @Column('json')
  service !: JSON

  // @OneToMany(() => Did, did => did.didDocument)
  // dids!: Did[]
  @OneToMany(() => DidDidDocument, didDidDocument => didDidDocument.didDocuments)
  didDidDocument!: DidDidDocument[]

  @CreateDateColumn()
  created_at!: Date;
  
  @UpdateDateColumn()
  updated_at!: Date;
}
