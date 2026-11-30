#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1034c824603bb0e6dcc51fbfa1b7f3e9a82bb674d2bafa47015268478b93129e/contract';
import endContract from '../../snapshots/1034c824603bb0e6dcc51fbfa1b7f3e9a82bb674d2bafa47015268478b93129e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a83e95bf7af8cf4e599ea60950d61f9f23097d5e27970f17519ef0f043df1220/contract';
import startContract from '../../snapshots/a83e95bf7af8cf4e599ea60950d61f9f23097d5e27970f17519ef0f043df1220/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'sign_in_challenges',
        column: col('purpose', 'character varying(20)', {
          notNull: true,
          default: lit('sign_in'),
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'sign_in_challenges',
        constraint: 'chk_sign_in_challenges_purpose_0b131616',
        expression: sql`purpose IN ('sign_in', 'password_change')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
