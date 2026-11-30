#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/a83e95bf7af8cf4e599ea60950d61f9f23097d5e27970f17519ef0f043df1220/contract';
import endContract from '../../snapshots/a83e95bf7af8cf4e599ea60950d61f9f23097d5e27970f17519ef0f043df1220/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b716da5328c6b525e211e7d09fb88054f9376cc292f54c423e586b13cfe9f751/contract';
import startContract from '../../snapshots/b716da5328c6b525e211e7d09fb88054f9376cc292f54c423e586b13cfe9f751/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'item_images',
        column: col('thumbnail_url', 'character varying(500)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 500 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
