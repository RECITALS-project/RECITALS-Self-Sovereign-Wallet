import { MigrationInterface, QueryRunner } from "typeorm";

export class KeyRefSupport1767000000000 implements MigrationInterface {
  name = 'KeyRefSupport1767000000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE \"temporary_did_key\" (\"id\" varchar PRIMARY KEY NOT NULL, \"did\" varchar NOT NULL, \"private_jwk\" text, \"key_ref\" varchar, \"public_jwk\" text, \"created_at\" datetime NOT NULL DEFAULT (datetime('now')))"
    );
    await queryRunner.query(
      "INSERT INTO \"temporary_did_key\"(\"id\", \"did\", \"private_jwk\", \"created_at\") SELECT \"id\", \"did\", \"private_jwk\", \"created_at\" FROM \"did_key\""
    );
    await queryRunner.query("DROP TABLE \"did_key\"");
    await queryRunner.query("ALTER TABLE \"temporary_did_key\" RENAME TO \"did_key\"");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("ALTER TABLE \"did_key\" RENAME TO \"temporary_did_key\"");
    await queryRunner.query(
      "CREATE TABLE \"did_key\" (\"id\" varchar PRIMARY KEY NOT NULL, \"did\" varchar NOT NULL, \"private_jwk\" text NOT NULL, \"created_at\" datetime NOT NULL DEFAULT (datetime('now')))"
    );
    await queryRunner.query(
      "INSERT INTO \"did_key\"(\"id\", \"did\", \"private_jwk\", \"created_at\") SELECT \"id\", \"did\", \"private_jwk\", \"created_at\" FROM \"temporary_did_key\""
    );
    await queryRunner.query("DROP TABLE \"temporary_did_key\"");
  }
}
