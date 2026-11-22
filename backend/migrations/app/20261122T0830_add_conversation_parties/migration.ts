#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/15b0466b8896307b5526cc7db60f7e467a5ecb5cbd8bc111ba72edbb01d12098/contract';
import startContract from '../../snapshots/15b0466b8896307b5526cc7db60f7e467a5ecb5cbd8bc111ba72edbb01d12098/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e1186d90fbe2e7780734142e2d2e0d12412f6ff55b5c58ffacfff082eee93506/contract';
import endContract from '../../snapshots/e1186d90fbe2e7780734142e2d2e0d12412f6ff55b5c58ffacfff082eee93506/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'conversations',
        column: 'provider_id',
        type: 'uuid',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'conversations',
        column: 'renter_id',
        type: 'uuid',
      }),
      this.createIndex({
        schema: 'public',
        table: 'conversations',
        index: 'conversations_provider_id_idx_d89e110d',
        columns: ['provider_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'conversations',
        index: 'conversations_renter_id_idx_51e57d69',
        columns: ['renter_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'conversations',
        index: 'uq_conversations_thread_38629e90',
        expression: sql`renter_id, provider_id, coalesce(item_id, '00000000-0000-0000-0000-000000000000'::uuid)`,
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'conversations',
        foreignKey: {
          name: 'conversations_provider_id_fkey',
          columns: ['provider_id'],
          references: { schema: 'public', table: 'provider_profiles', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'conversations',
        foreignKey: {
          name: 'conversations_renter_id_fkey',
          columns: ['renter_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
