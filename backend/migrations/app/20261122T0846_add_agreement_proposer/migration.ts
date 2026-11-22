#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/bc9ddcf35be4c4435cafaad970360236371c7db4821c61e39aac3e400474213c/contract';
import endContract from '../../snapshots/bc9ddcf35be4c4435cafaad970360236371c7db4821c61e39aac3e400474213c/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e1186d90fbe2e7780734142e2d2e0d12412f6ff55b5c58ffacfff082eee93506/contract';
import startContract from '../../snapshots/e1186d90fbe2e7780734142e2d2e0d12412f6ff55b5c58ffacfff082eee93506/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'rental_agreements',
        column: col('proposed_by_id', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'rental_agreements',
        index: 'rental_agreements_proposed_by_id_idx_3be75243',
        columns: ['proposed_by_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rental_agreements',
        foreignKey: {
          name: 'rental_agreements_proposed_by_id_fkey',
          columns: ['proposed_by_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
