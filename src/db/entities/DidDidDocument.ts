import { Entity, ManyToOne, JoinColumn, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn} from 'typeorm'
import { Did } from './Did'
import { DidDocument } from './DidDocument'

@Entity('did_did_document')
export class DidDidDocument {
  @PrimaryGeneratedColumn()
  id!: number

  @ManyToOne(() => Did, did => did.dids, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'did_id'})
  did!: Did

  @ManyToOne(() => DidDocument, didDocument => didDocument.didDidDocument, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'did_document_id'})
  didDocuments!: DidDocument

  @CreateDateColumn()
  created_at!: Date;
  
  @UpdateDateColumn()
  updated_at!: Date;
}
