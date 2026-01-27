import { MigrationInterface, QueryRunner } from "typeorm";

export class RenameKeyTable1767001000000 implements MigrationInterface {
  name = 'RenameKeyTable1767001000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasDidKey = await queryRunner.hasTable('did_key')
    if (hasDidKey) {
      return
    }
    const hasKey = await queryRunner.hasTable('key')
    if (hasKey) {
      await queryRunner.query(`ALTER TABLE "key" RENAME TO "did_key"`)
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasKey = await queryRunner.hasTable('key')
    if (hasKey) {
      return
    }
    const hasDidKey = await queryRunner.hasTable('did_key')
    if (hasDidKey) {
      await queryRunner.query(`ALTER TABLE "did_key" RENAME TO "key"`)
    }
  }
}

