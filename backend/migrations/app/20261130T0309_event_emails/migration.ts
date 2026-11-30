#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/53aeeeece2d8da4affdc82b6ec23cfc775d81d99c3064ffceff92dd0d7e99fd7/contract';
import startContract from '../../snapshots/53aeeeece2d8da4affdc82b6ec23cfc775d81d99c3064ffceff92dd0d7e99fd7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b716da5328c6b525e211e7d09fb88054f9376cc292f54c423e586b13cfe9f751/contract';
import endContract from '../../snapshots/b716da5328c6b525e211e7d09fb88054f9376cc292f54c423e586b13cfe9f751/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'notifications',
        column: col('email_attempts', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'notifications',
        column: col('email_status', 'character varying(10)', {
          notNull: true,
          default: lit('none'),
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'notifications',
        column: col('emailed_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user_profiles',
        column: col('email_agreements', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user_profiles',
        column: col('email_messages', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user_profiles',
        column: col('email_reminders', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'user_profiles',
        column: col('email_requests', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'notifications',
        constraint: 'chk_notifications_email_attempts_ba78d253',
        expression: sql`email_attempts >= 0`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'notifications',
        constraint: 'chk_notifications_email_status_7b6d714d',
        expression: sql`email_status IN ('none', 'pending', 'sent', 'skipped', 'failed')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'notifications',
        index: 'notifications_email_status_created_at_idx_a00f59f0',
        columns: ['email_status', 'created_at'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
