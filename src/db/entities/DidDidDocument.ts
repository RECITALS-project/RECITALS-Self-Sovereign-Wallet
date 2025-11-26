import { Entity, ManyToOne, JoinColumn, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn} from 'typeorm'

@Entity('did_did_document')
export class DidDidDocument {
  @PrimaryGeneratedColumn()
  id!: number

  @ManyToOne('Did', 'dids', {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'did_id'})
  did!: any

  @ManyToOne('DidDocument', 'didDidDocument', {
    onDelete: 'CASCADE'
  })
  @JoinColumn({name: 'did_document_id'})
  didDocuments!: any

  @CreateDateColumn()
  created_at!: Date;
  
  @UpdateDateColumn()
  updated_at!: Date;
}
