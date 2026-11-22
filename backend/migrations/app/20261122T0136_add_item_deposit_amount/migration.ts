#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/17adc5abb73db72d2df32e77cc0691ff386ce2d501b07531b5692f091e73e00f/contract';
import startContract from '../../snapshots/17adc5abb73db72d2df32e77cc0691ff386ce2d501b07531b5692f091e73e00f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7cd70babc5992309f32553cc0cb972e6f78e8472b1afbd55829dd07f54bf8eca/contract';
import endContract from '../../snapshots/7cd70babc5992309f32553cc0cb972e6f78e8472b1afbd55829dd07f54bf8eca/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'items',
        column: col('deposit_amount', 'numeric(12,2)', {
          codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 12, scale: 2 } },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'items',
        constraint: 'chk_items_deposit_nonneg_45a639de',
        expression: sql`deposit_amount IS NULL OR deposit_amount >= 0`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
