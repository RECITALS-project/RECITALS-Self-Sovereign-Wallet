import { MigrationInterface, QueryRunner } from "typeorm";

export class RemovePrivateJwk1769600000000 implements MigrationInterface {
  name = "RemovePrivateJwk1769600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasDidKey = await queryRunner.hasTable("did_key");
    if (!hasDidKey) return;

    await queryRunner.query(
      'DELETE FROM "did_key" WHERE "key_ref" IS NULL OR "key_ref" = \'\''
    );
    await queryRunner.query(
      'CREATE TABLE "temporary_did_key" ("id" varchar PRIMARY KEY NOT NULL, "did" varchar NOT NULL, "key_ref" varchar, "public_jwk" text, "created_at" datetime NOT NULL DEFAULT (datetime(\'now\')))'
    );
    await queryRunner.query(
      'INSERT INTO "temporary_did_key"("id", "did", "key_ref", "public_jwk", "created_at") SELECT "id", "did", "key_ref", "public_jwk", "created_at" FROM "did_key"'
    );
    await queryRunner.query('DROP TABLE "did_key"');
    await queryRunner.query('ALTER TABLE "temporary_did_key" RENAME TO "did_key"');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasDidKey = await queryRunner.hasTable("did_key");
    if (!hasDidKey) return;

    await queryRunner.query(
      'CREATE TABLE "temporary_did_key" ("id" varchar PRIMARY KEY NOT NULL, "did" varchar NOT NULL, "private_jwk" text, "key_ref" varchar, "public_jwk" text, "created_at" datetime NOT NULL DEFAULT (datetime(\'now\')))'
    );
    await queryRunner.query(
      'INSERT INTO "temporary_did_key"("id", "did", "key_ref", "public_jwk", "created_at") SELECT "id", "did", "key_ref", "public_jwk", "created_at" FROM "did_key"'
    );
    await queryRunner.query('DROP TABLE "did_key"');
    await queryRunner.query('ALTER TABLE "temporary_did_key" RENAME TO "did_key"');
  }
}
