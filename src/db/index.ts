import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { Entities, migrations } from '@veramo/data-store'

export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: false,
  migrations,
  entities: Entities,
})
