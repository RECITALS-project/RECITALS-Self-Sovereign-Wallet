import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm'
import type { DidRecord } from './DidRecord.js'

/**
 * Blockchain Verification Method Entity
 * Represents a verification method (public key) associated with a DID on blockchain
 */
@Entity('verification_methods')
export class VerificationMethod {
  @PrimaryGeneratedColumn()
  id!: number

  @Column('varchar')
  did!: string // Linked DID

  @Column('varchar')
  key_id!: string // Unique ID for the key (e.g., "key-1", "key-2")

  @Column('varchar')
  key_type!: string // e.g., "Ed25519", "RSA", "JsonWebKey2020"

  @Column('text')
  public_key!: string // base58/base64/JWK format

  @Column('varchar', { nullable: true })
  controller!: string | null

  @Column('integer', { default: 1 })
  active!: number // 1 = active, 0 = inactive

  @CreateDateColumn()
  added_at!: Date

  @ManyToOne('DidRecord', 'verificationMethods', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'did', referencedColumnName: 'did' })
  didRecord!: DidRecord
}

