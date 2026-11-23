#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/bc9ddcf35be4c4435cafaad970360236371c7db4821c61e39aac3e400474213c/contract';
import startContract from '../../snapshots/bc9ddcf35be4c4435cafaad970360236371c7db4821c61e39aac3e400474213c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c8c79662b0bd0c90a4a3275b5c98401ee761fb6ef6b5a0980372343e177d49a3/contract';
import endContract from '../../snapshots/c8c79662b0bd0c90a4a3275b5c98401ee761fb6ef6b5a0980372343e177d49a3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'reviews',
        column: col('hidden_at', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
