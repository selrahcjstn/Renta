import type { ReactNode } from 'react';

/** The listings area of the dashboard. Item listings arrive in the next step; until then it shows the empty state. */
export function ListingsSection({ stats, empty }: { stats: (activeCount: number) => ReactNode; empty: ReactNode }) {
  return (
    <>
      {stats(0)}
      {empty}
    </>
  );
}
