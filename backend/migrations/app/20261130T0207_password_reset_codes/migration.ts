#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/702f0b0cdb0e61c1550f83047814719ce2172b9f6eb443098b6df9d2fe7fb3af/contract';
import endContract from '../../snapshots/702f0b0cdb0e61c1550f83047814719ce2172b9f6eb443098b6df9d2fe7fb3af/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/fc35622f9147b40cf9afb0703a87bd6300e2db1e3dc4117191a4713b15961b74/contract';
import startContract from '../../snapshots/fc35622f9147b40cf9afb0703a87bd6300e2db1e3dc4117191a4713b15961b74/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'password_reset_tokens',
        column: col('attempts', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'password_reset_tokens',
        column: 'code_hash',
        type: 'character(64)',
        temporaryDefault: sql`''`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'password_reset_tokens',
        constraint: 'chk_password_reset_tokens_attempts_b3d879c1',
        expression: sql`attempts >= 0`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
