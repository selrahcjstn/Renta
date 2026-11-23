import { Link } from 'react-router';
import { formatDate, formatRate } from '../../../shared/lib/format';
import { paths } from '../../../shared/routing/paths';
import { Stars } from '../../reviews/components/Stars';
import { useAdminList } from '../api/admin-api';
import { AdminPageHeader, AdminStatus, Cell, FilterBar, ListView, Who, statusText, useListParams } from '../components/AdminUi';
import { ActionButtons, actionsFor } from '../components/Moderation';

const options = (values: string[]) => values.map((value) => ({ value, label: statusText(value) }));

/** Search and view accounts; suspend or reactivate them (PRD ADMIN-02, ADMIN-06). */
export function AdminUsersPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('users', params);
  return (
    <>
      <AdminPageHeader title="Accounts" description="Search by name or email. Suspended accounts are signed out and can't sign in." />
      <FilterBar params={params} onChange={setParams} placeholder="Name or email" statuses={[...options(['active', 'suspended', 'deactivated']), { value: 'admin', label: 'Admins' }]} allLabel="All accounts" />
      <ListView
        query={query}
        params={params}
        onPage={(page) => setParams({ page })}
        label="Accounts"
        columns={['Account', 'Role', 'Status', 'Shop', 'Open reports', 'Joined', '']}
        empty="No accounts yet"
        row={(u) => (
          <tr key={u.id}>
            <Cell>
              <Who name={u.fullName} detail={u.email} />
            </Cell>
            <Cell className="capitalize">{u.role}</Cell>
            <Cell>
              <AdminStatus status={u.status} />
            </Cell>
            <Cell>{u.shops.length ? u.shops.map((s) => <span key={s.id} className="block">{s.name}</span>) : <span className="text-ink-muted">—</span>}</Cell>
            <Cell className={u.openReports ? 'tabular font-semibold text-danger-ink' : 'tabular text-ink-soft'}>{u.openReports}</Cell>
            <Cell className="tabular whitespace-nowrap text-ink-soft">{formatDate(u.createdAt)}</Cell>
            <Cell>{u.role !== 'admin' && <ActionButtons actions={actionsFor({ type: 'user', id: u.id, status: u.status, name: u.fullName })} />}</Cell>
          </tr>
        )}
      />
    </>
  );
}

/** Shops and their owners; suspend or reactivate them (PRD ADMIN-03). */
export function AdminShopsPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('shops', params);
  return (
    <>
      <AdminPageHeader title="Shops" description="Search by shop name or owner. A suspended shop and its listings are hidden from renters." />
      <FilterBar params={params} onChange={setParams} placeholder="Shop name, owner name or email" statuses={options(['active', 'paused', 'suspended', 'deactivated'])} />
      <ListView
        query={query}
        params={params}
        onPage={(page) => setParams({ page })}
        label="Shops"
        columns={['Shop', 'Owner', 'Status', 'Listings', 'Opened', '']}
        empty="No shops yet"
        row={(s) => (
          <tr key={s.id}>
            <Cell>
              <Link to={paths.shop(s.id)} className="font-semibold text-ink hover:text-primary-dark">
                {s.name}
              </Link>
              <span className="block text-caption text-ink-soft">{s.area ?? 'No location'}</span>
            </Cell>
            <Cell>
              <Who name={s.owner.fullName} detail={s.owner.email} />
            </Cell>
            <Cell>
              <AdminStatus status={s.status} />
            </Cell>
            <Cell className="tabular">{s.listings}</Cell>
            <Cell className="tabular whitespace-nowrap text-ink-soft">{formatDate(s.createdAt)}</Cell>
            <Cell>
              <ActionButtons actions={actionsFor({ type: 'provider', id: s.id, status: s.status, name: s.name })} />
            </Cell>
          </tr>
        )}
      />
    </>
  );
}

/** Listings; hide or restore them (PRD ADMIN-04). */
export function AdminListingsPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('items', params);
  return (
    <>
      <AdminPageHeader title="Listings" description="Search by listing or shop name. Hidden listings are invisible to renters and locked for the owner." />
      <FilterBar params={params} onChange={setParams} placeholder="Listing or shop name" statuses={options(['active', 'unavailable', 'draft', 'archived', 'hidden'])} />
      <ListView
        query={query}
        params={params}
        onPage={(page) => setParams({ page })}
        label="Listings"
        columns={['Listing', 'Shop', 'Rate', 'Status', 'Added', '']}
        empty="No listings yet"
        row={(i) => (
          <tr key={i.id}>
            <Cell>
              <Link to={paths.item(i.id)} className="font-semibold text-ink hover:text-primary-dark">
                {i.name}
              </Link>
            </Cell>
            <Cell>{i.shop.name}</Cell>
            <Cell className="tabular whitespace-nowrap">{formatRate(i.rentalRate, i.rateUnit)}</Cell>
            <Cell>
              <AdminStatus status={i.status} />
            </Cell>
            <Cell className="tabular whitespace-nowrap text-ink-soft">{formatDate(i.createdAt)}</Cell>
            <Cell>
              <ActionButtons actions={actionsFor({ type: 'item', id: i.id, status: i.status, name: i.name })} />
            </Cell>
          </tr>
        )}
      />
    </>
  );
}

/** Reviews; hide or show them (PRD REP-05). */
export function AdminReviewsPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('reviews', params);
  return (
    <>
      <AdminPageHeader title="Reviews" description="Hidden reviews leave the shop page and its rating." />
      <FilterBar params={params} onChange={setParams} placeholder="Words in the review, shop or author" statuses={options(['visible', 'hidden'])} allLabel="All reviews" />
      <ListView
        query={query}
        params={params}
        onPage={(page) => setParams({ page })}
        label="Reviews"
        columns={['Review', 'Shop', 'Author', 'Status', 'Posted', '']}
        empty="No reviews yet"
        row={(r) => {
          const status = r.hiddenAt ? 'hidden' : 'visible';
          return (
            <tr key={r.id}>
              <Cell className="max-w-xs">
                <Stars rating={r.rating} />
                {r.comment && <span className="mt-1 block whitespace-pre-line">{r.comment}</span>}
              </Cell>
              <Cell>{r.shop.name}</Cell>
              <Cell>
                <Who name={r.author.fullName} detail={r.author.email} />
              </Cell>
              <Cell>
                <AdminStatus status={status} />
              </Cell>
              <Cell className="tabular whitespace-nowrap text-ink-soft">{formatDate(r.createdAt)}</Cell>
              <Cell>
                <ActionButtons actions={actionsFor({ type: 'review', id: r.id, status, name: 'this review' })} />
              </Cell>
            </tr>
          );
        }}
      />
    </>
  );
}

/** Rental records for support, read only (PRD ADMIN-07). */
export function AdminRentalsPage() {
  const [params, setParams] = useListParams();
  const query = useAdminList('rentals', params);
  return (
    <>
      <AdminPageHeader title="Rentals" description="Requests and rentals, for support. Read only." />
      <FilterBar
        params={params}
        onChange={setParams}
        placeholder="Item, shop or renter"
        statuses={options(['PENDING', 'AGREEMENT_PENDING', 'AGREEMENT_CONFIRMED', 'ITEM_RELEASED', 'ONGOING', 'RETURN_PENDING', 'OVERDUE', 'COMPLETED', 'CANCELLED', 'REJECTED'])}
      />
      <ListView
        query={query}
        params={params}
        onPage={(page) => setParams({ page })}
        label="Rentals"
        columns={['Item', 'Shop', 'Renter', 'Dates', 'Status']}
        empty="No rentals yet"
        row={(r) => (
          <tr key={r.id}>
            <Cell className="font-semibold">{r.itemName}</Cell>
            <Cell>{r.shop.name}</Cell>
            <Cell>
              <Who name={r.renter.fullName} detail={r.renter.email} />
            </Cell>
            <Cell className="tabular whitespace-nowrap text-ink-soft">
              {formatDate(r.startsAt)} – {formatDate(r.endsAt)}
            </Cell>
            <Cell>
              <AdminStatus status={r.state} />
            </Cell>
          </tr>
        )}
      />
    </>
  );
}
