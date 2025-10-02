import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateSchema1759405814348 implements MigrationInterface {
    name = 'UpdateSchema1759405814348'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "temporary_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "alsoKnownAs" json NOT NULL, "controller" json NOT NULL, "verificationMethod" json NOT NULL, "authentication" json NOT NULL, "assertionMethod" json NOT NULL, "keyAgreement" json NOT NULL, "capabilityInvocation" json NOT NULL, "capabilityDelegation" json NOT NULL, "service" json NOT NULL, "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`INSERT INTO "temporary_did_document"("id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service", "did_id", "did_document_id" FROM "did_document"`);
        await queryRunner.query(`DROP TABLE "did_document"`);
        await queryRunner.query(`ALTER TABLE "temporary_did_document" RENAME TO "did_document"`);
        await queryRunner.query(`CREATE TABLE "did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`CREATE TABLE "temporary_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "alsoKnownAs" json NOT NULL, "controller" json NOT NULL, "verificationMethod" json NOT NULL, "authentication" json NOT NULL, "assertionMethod" json NOT NULL, "keyAgreement" json NOT NULL, "capabilityInvocation" json NOT NULL, "capabilityDelegation" json NOT NULL, "service" json NOT NULL)`);
        await queryRunner.query(`INSERT INTO "temporary_did_document"("id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service") SELECT "id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service" FROM "did_document"`);
        await queryRunner.query(`DROP TABLE "did_document"`);
        await queryRunner.query(`ALTER TABLE "temporary_did_document" RENAME TO "did_document"`);
        await queryRunner.query(`CREATE TABLE "temporary_did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer, CONSTRAINT "FK_670a0c77c824afea63813736ba9" FOREIGN KEY ("did_id") REFERENCES "did" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_2d1233873870cb8d517e365173c" FOREIGN KEY ("did_document_id") REFERENCES "did_document" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_did_did_document"("id", "created_at", "updated_at", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "did_id", "did_document_id" FROM "did_did_document"`);
        await queryRunner.query(`DROP TABLE "did_did_document"`);
        await queryRunner.query(`ALTER TABLE "temporary_did_did_document" RENAME TO "did_did_document"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "did_did_document" RENAME TO "temporary_did_did_document"`);
        await queryRunner.query(`CREATE TABLE "did_did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`INSERT INTO "did_did_document"("id", "created_at", "updated_at", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "did_id", "did_document_id" FROM "temporary_did_did_document"`);
        await queryRunner.query(`DROP TABLE "temporary_did_did_document"`);
        await queryRunner.query(`ALTER TABLE "did_document" RENAME TO "temporary_did_document"`);
        await queryRunner.query(`CREATE TABLE "did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "alsoKnownAs" json NOT NULL, "controller" json NOT NULL, "verificationMethod" json NOT NULL, "authentication" json NOT NULL, "assertionMethod" json NOT NULL, "keyAgreement" json NOT NULL, "capabilityInvocation" json NOT NULL, "capabilityDelegation" json NOT NULL, "service" json NOT NULL, "did_id" integer, "did_document_id" integer)`);
        await queryRunner.query(`INSERT INTO "did_document"("id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service") SELECT "id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service" FROM "temporary_did_document"`);
        await queryRunner.query(`DROP TABLE "temporary_did_document"`);
        await queryRunner.query(`DROP TABLE "did_did_document"`);
        await queryRunner.query(`ALTER TABLE "did_document" RENAME TO "temporary_did_document"`);
        await queryRunner.query(`CREATE TABLE "did_document" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "alsoKnownAs" json NOT NULL, "controller" json NOT NULL, "verificationMethod" json NOT NULL, "authentication" json NOT NULL, "assertionMethod" json NOT NULL, "keyAgreement" json NOT NULL, "capabilityInvocation" json NOT NULL, "capabilityDelegation" json NOT NULL, "service" json NOT NULL, "did_id" integer, "did_document_id" integer, CONSTRAINT "FK_5437875d2d20aa469472d0333d4" FOREIGN KEY ("did_document_id") REFERENCES "did_document" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_c1774b5222a9ebc8c3c82f31109" FOREIGN KEY ("did_id") REFERENCES "did" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "did_document"("id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service", "did_id", "did_document_id") SELECT "id", "created_at", "updated_at", "alsoKnownAs", "controller", "verificationMethod", "authentication", "assertionMethod", "keyAgreement", "capabilityInvocation", "capabilityDelegation", "service", "did_id", "did_document_id" FROM "temporary_did_document"`);
        await queryRunner.query(`DROP TABLE "temporary_did_document"`);
    }

}
