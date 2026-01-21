import { Entity, Column, PrimaryColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm'
import type { VerificationMethod } from './VerificationMethod.js'

/**
 * Blockchain DID Record Entity
 * Represents a DID registered on the blockchain (or blockchain simulation)
 * This is the public, immutable record of DID registration
 */
@Entity('did_records')
export class DidRecord {
  @PrimaryColumn('varchar')
  did!: string

  @Column('varchar', { nullable: true })
  controller!: string | null

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date

  @Column('integer', { default: 0 })
  deactivated!: number // 0 = active, 1 = deactivated

  @Column('integer', { default: 1 })
  version!: number

  @OneToMany('VerificationMethod', 'didRecord', { cascade: true })
  verificationMethods!: VerificationMethod[]
}

