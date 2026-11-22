#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/15b0466b8896307b5526cc7db60f7e467a5ecb5cbd8bc111ba72edbb01d12098/contract';
import endContract from '../../snapshots/15b0466b8896307b5526cc7db60f7e467a5ecb5cbd8bc111ba72edbb01d12098/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/7cd70babc5992309f32553cc0cb972e6f78e8472b1afbd55829dd07f54bf8eca/contract';
import startContract from '../../snapshots/7cd70babc5992309f32553cc0cb972e6f78e8472b1afbd55829dd07f54bf8eca/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'rental_request_events',
        columns: [
          col('actor_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('rental_request_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chk_rental_request_events_status_9486181e',
            sql`status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rental_request_events',
        index: 'rental_request_events_actor_id_idx_69a2164d',
        columns: ['actor_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'rental_request_events',
        index: 'rental_request_events_rental_request_id_idx_6470db37',
        columns: ['rental_request_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rental_request_events',
        foreignKey: {
          name: 'rental_request_events_rental_request_id_fkey',
          columns: ['rental_request_id'],
          references: { schema: 'public', table: 'rental_requests', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'rental_request_events',
        foreignKey: {
          name: 'rental_request_events_actor_id_fkey',
          columns: ['actor_id'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
