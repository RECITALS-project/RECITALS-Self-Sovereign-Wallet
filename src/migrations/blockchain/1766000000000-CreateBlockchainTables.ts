import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBlockchainTables1766000000000 implements MigrationInterface {
    name = 'CreateBlockchainTables1766000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create did_records table
        await queryRunner.query(`
            CREATE TABLE "did_records" (
                "did" varchar PRIMARY KEY NOT NULL,
                "controller" varchar,
                "created_at" datetime NOT NULL DEFAULT (datetime('now')),
                "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
                "deactivated" integer NOT NULL DEFAULT (0),
                "version" integer NOT NULL DEFAULT (1)
            )
        `);

        // Create verification_methods table
        await queryRunner.query(`
            CREATE TABLE "verification_methods" (
                "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
                "did" varchar NOT NULL,
                "key_id" varchar NOT NULL,
                "key_type" varchar NOT NULL,
                "public_key" text NOT NULL,
                "controller" varchar,
                "active" integer NOT NULL DEFAULT (1),
                "added_at" datetime NOT NULL DEFAULT (datetime('now')),
                FOREIGN KEY ("did") REFERENCES "did_records"("did") ON DELETE CASCADE
            )
        `);

        // Create indexes for better query performance
        await queryRunner.query(`CREATE INDEX "IDX_verification_methods_did" ON "verification_methods" ("did")`);
        await queryRunner.query(`CREATE INDEX "IDX_verification_methods_key_id" ON "verification_methods" ("key_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_did_records_deactivated" ON "did_records" ("deactivated")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_did_records_deactivated"`);
        await queryRunner.query(`DROP INDEX "IDX_verification_methods_key_id"`);
        await queryRunner.query(`DROP INDEX "IDX_verification_methods_did"`);
        await queryRunner.query(`DROP TABLE "verification_methods"`);
        await queryRunner.query(`DROP TABLE "did_records"`);
    }
}

