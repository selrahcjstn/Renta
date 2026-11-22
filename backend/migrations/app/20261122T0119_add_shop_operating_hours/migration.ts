#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/17adc5abb73db72d2df32e77cc0691ff386ce2d501b07531b5692f091e73e00f/contract';
import endContract from '../../snapshots/17adc5abb73db72d2df32e77cc0691ff386ce2d501b07531b5692f091e73e00f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/fed8417cf545f6782bc2f434bba5198a0e13e6962c3cdb957ff7f395b2a51221/contract';
import startContract from '../../snapshots/fed8417cf545f6782bc2f434bba5198a0e13e6962c3cdb957ff7f395b2a51221/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'provider_profiles',
        column: col('operating_hours', 'character varying(300)', {
          codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 300 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
