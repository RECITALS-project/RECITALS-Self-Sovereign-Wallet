import { MigrationInterface, QueryRunner } from "typeorm";

export class Teresa1759751924401 implements MigrationInterface {
    name = 'Teresa1759751924401'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "verifiable_credentials" ("id" varchar PRIMARY KEY NOT NULL, "type" varchar NOT NULL, "issuer" varchar NOT NULL, "subject" varchar NOT NULL, "jwt" text NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "keys" ("id" varchar PRIMARY KEY NOT NULL, "did" varchar NOT NULL, "private_jwk" text NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE TABLE "identities" ("id" varchar PRIMARY KEY NOT NULL, "did" varchar NOT NULL, "alias" varchar NOT NULL, "role" varchar NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "UQ_a176a3e03f881aa2f03c31cb2e3" UNIQUE ("did"))`);
        await queryRunner.query(`CREATE TABLE "did_registry" ("did" varchar PRIMARY KEY NOT NULL, "publicKeyJwk" text NOT NULL)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "did_registry"`);
        await queryRunner.query(`DROP TABLE "identities"`);
        await queryRunner.query(`DROP TABLE "keys"`);
        await queryRunner.query(`DROP TABLE "verifiable_credentials"`);
    }

}
