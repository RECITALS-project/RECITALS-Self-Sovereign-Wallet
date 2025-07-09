import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity('did_registry')
export class DidRegistry {
  @PrimaryColumn()
  did!: string

  @Column('simple-json')
  publicKeyJwk!: any
}
