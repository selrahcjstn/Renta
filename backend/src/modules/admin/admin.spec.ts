import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { excerpt, matches, newestFirst, paginate } from './admin-search.js';
import { AdminGuard } from './admin.guard.js';

const contextFor = (user: { role: string } | undefined) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as unknown as ExecutionContext;

describe('admin', () => {
  it('lets admins through and refuses everyone else', () => {
    const guard = new AdminGuard();
    expect(guard.canActivate(contextFor({ role: 'admin' }))).toBe(true);
    for (const user of [{ role: 'owner' }, { role: 'renter' }, undefined]) {
      expect(() => guard.canActivate(contextFor(user))).toThrow(ForbiddenException);
    }
  });

  it('matches when every word appears in any field, ignoring case', () => {
    expect(matches(undefined, 'Ana Reyes')).toBe(true);
    expect(matches('  ', 'Ana Reyes')).toBe(true);
    expect(matches('ana REY', 'Ana Reyes', 'ana@test.local')).toBe(true);
    expect(matches('ana lens', 'Ana Reyes', null, 'Lens Lab')).toBe(true);
    expect(matches('ana ben', 'Ana Reyes')).toBe(false);
  });

  it('pages 25 at a time and reports the total', () => {
    const rows = Array.from({ length: 30 }, (_, i) => i);
    expect(paginate(rows)).toMatchObject({ total: 30, page: 1, pageSize: 25 });
    expect(paginate(rows, 2).results).toEqual([25, 26, 27, 28, 29]);
    expect(paginate(rows, 3).results).toEqual([]);
  });

  it('sorts newest first with a stable tie-break', () => {
    const same = new Date('2026-11-20T00:00:00Z');
    const rows = [
      { id: 'a', createdAt: same },
      { id: 'c', createdAt: new Date('2026-11-21T00:00:00Z') },
      { id: 'b', createdAt: same },
    ];
    expect(rows.sort(newestFirst).map((r) => r.id)).toEqual(['c', 'b', 'a']);
  });

  it('shortens long messages for report summaries', () => {
    expect(excerpt('Short')).toBe('Short');
    expect(excerpt('x'.repeat(130))).toHaveLength(120);
    expect(excerpt('x'.repeat(130)).endsWith('…')).toBe(true);
  });
});
