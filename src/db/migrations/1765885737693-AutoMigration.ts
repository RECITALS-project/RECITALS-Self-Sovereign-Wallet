import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1765885737693 implements MigrationInterface {
    name = 'AutoMigration1765885737693'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "verifiable_credential" ("id" varchar PRIMARY KEY NOT NULL, "type" varchar NOT NULL, "issuer" varchar NOT NULL, "subject" varchar NOT NULL, "jwt" text NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "challenges" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "requestId" varchar NOT NULL, "challenge" varchar NOT NULL, "domain" varchar NOT NULL, "policyName" varchar NOT NULL, "query" text NOT NULL, "used" boolean NOT NULL DEFAULT (0), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "expires_at" datetime NOT NULL, CONSTRAINT "UQ_4496d5bddaf1355ed21476dfa69" UNIQUE ("requestId"), CONSTRAINT "UQ_3c59c2e607ccd30686e55b2c1a2" UNIQUE ("challenge"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4496d5bddaf1355ed21476dfa6" ON "challenges" ("requestId") `);
        await queryRunner.query(`CREATE INDEX "IDX_3c59c2e607ccd30686e55b2c1a" ON "challenges" ("challenge") `);
        await queryRunner.query(`CREATE TABLE "did_key" ("id" varchar PRIMARY KEY NOT NULL, "did" varchar NOT NULL, "private_jwk" text NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`CREATE TABLE "did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "alsoKnownAs" json NOT NULL, "controller" json NOT NULL, "verificationMethod" json NOT NULL, "authentication" json NOT NULL, "assertionMethod" json NOT NULL, "keyAgreement" json NOT NULL, "capabilityInvocation" json NOT NULL, "capabilityDelegation" json NOT NULL, "service" json NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "did" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "value" varchar NOT NULL, "status" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "participant_id" integer)`);
        await queryRunner.query(`CREATE TABLE "participant" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "role" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_85ab89a5886f386b29db095026c" UNIQUE ("title"))`);
        await queryRunner.query(`CREATE TABLE "temporary_did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer, CONSTRAINT "FK_670a0c77c824afea63813736ba9" FOREIGN KEY ("did_id") REFERENCES "did" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_2d1233873870cb8d517e365173c" FOREIGN KEY ("did_document_id") REFERENCES "did_document" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_did_did_document"("id", "created_at", "updated_at", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "did_id", "did_document_id" FROM "did_did_document"`);
        await queryRunner.query(`DROP TABLE "did_did_document"`);
        await queryRunner.query(`ALTER TABLE "temporary_did_did_document" RENAME TO "did_did_document"`);
        await queryRunner.query(`CREATE TABLE "temporary_did" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "value" varchar NOT NULL, "status" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "participant_id" integer, CONSTRAINT "FK_e91bcb677b21ff5437a82dd8634" FOREIGN KEY ("participant_id") REFERENCES "participant" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_did"("id", "value", "status", "created_at", "updated_at", "participant_id") SELECT "id", "value", "status", "created_at", "updated_at", "participant_id" FROM "did"`);
        await queryRunner.query(`DROP TABLE "did"`);
        await queryRunner.query(`ALTER TABLE "temporary_did" RENAME TO "did"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "did" RENAME TO "temporary_did"`);
        await queryRunner.query(`CREATE TABLE "did" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "value" varchar NOT NULL, "status" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "participant_id" integer)`);
        await queryRunner.query(`INSERT INTO "did"("id", "value", "status", "created_at", "updated_at", "participant_id") SELECT "id", "value", "status", "created_at", "updated_at", "participant_id" FROM "temporary_did"`);
        await queryRunner.query(`DROP TABLE "temporary_did"`);
        await queryRunner.query(`ALTER TABLE "did_did_document" RENAME TO "temporary_did_did_document"`);
        await queryRunner.query(`CREATE TABLE "did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`INSERT INTO "did_did_document"("id", "created_at", "updated_at", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "did_id", "did_document_id" FROM "temporary_did_did_document"`);
        await queryRunner.query(`DROP TABLE "temporary_did_did_document"`);
        await queryRunner.query(`DROP TABLE "participant"`);
        await queryRunner.query(`DROP TABLE "did"`);
        await queryRunner.query(`DROP TABLE "did_document"`);
        await queryRunner.query(`DROP TABLE "did_did_document"`);
        await queryRunner.query(`DROP TABLE "did_key"`);
        await queryRunner.query(`DROP INDEX "IDX_3c59c2e607ccd30686e55b2c1a"`);
        await queryRunner.query(`DROP INDEX "IDX_4496d5bddaf1355ed21476dfa6"`);
        await queryRunner.query(`DROP TABLE "challenges"`);
        await queryRunner.query(`DROP TABLE "verifiable_credential"`);
    }

}
