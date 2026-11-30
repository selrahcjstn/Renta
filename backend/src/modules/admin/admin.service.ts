import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { toMoneyString, type MoneyInput } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OPEN_RENTAL_STATUSES } from '../requests/agreements.service.js';
import { forgetDevices } from '../auth/sign-in-code.service.js';
import { excerpt, matches, newestFirst, paginate } from './admin-search.js';
import type { AuditQueryDto, ItemQueryDto, RentalQueryDto, ReportQueryDto, ReviewQueryDto, ShopQueryDto, UserQueryDto } from './dto/admin.dto.js';
import type {
  AdminItemEntity,
  AdminRentalEntity,
  AdminReportEntity,
  AdminReviewEntity,
  AdminShopEntity,
  AdminSummaryEntity,
  AdminUserEntity,
  AuditEntryEntity,
  ModerationSubject,
  PersonRef,
  ReportTargetEntity,
  ShopRef,
} from './entities/admin.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;
type AuditTarget = 'user' | 'provider' | 'item' | 'review' | 'report' | 'rental';

const OPEN_REPORTS = ['open', 'reviewing'];
const OUT_NOW = ['ITEM_RELEASED', 'ONGOING', 'RETURN_PENDING', 'OVERDUE'];
const REMOVED = '(removed)';

/**
 * The admin dashboard (PRD 5.12, REP-04/05). Every change is written to the audit log in the same
 * transaction (ADMIN-08) and is reversible: accounts and shops are suspended, listings and
 * reviews hidden, never deleted.
 */
@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  // ---- Overview -------------------------------------------------------------------------------

  async summary(): Promise<AdminSummaryEntity> {
    const db = this.db.orm.public;
    const [users, shops, items, rentals, reports, recent] = await Promise.all([
      db.User.select('status').all(),
      db.ProviderProfile.select('status').all(),
      db.Item.select('status').all(),
      db.Rental.select('status').all(),
      db.Report.where((r) => r.status.in(OPEN_REPORTS)).select('id').all(),
      db.AdminAuditLog.orderBy([(a) => a.createdAt.desc(), (a) => a.id.desc()]).limit(5).all(),
    ]);
    const count = (rows: { status: string }[], status: string) => rows.filter((r) => r.status === status).length;
    return {
      users: { total: users.length, flagged: count(users, 'suspended') },
      shops: { total: shops.length, flagged: count(shops, 'suspended') },
      listings: { total: items.length, flagged: count(items, 'hidden') },
      rentals: { total: rentals.length, flagged: count(rentals, 'OVERDUE') },
      rentalsOut: rentals.filter((r) => OUT_NOW.includes(r.status)).length,
      openReports: reports.length,
      recentActions: await this.auditEntries(recent),
    };
  }

  async audit(query: AuditQueryDto) {
    const rows = await this.db.orm.public.AdminAuditLog.orderBy([(a) => a.createdAt.desc(), (a) => a.id.desc()]).all();
    const page = paginate(rows, query.page);
    return { ...page, results: await this.auditEntries(page.results) };
  }

  // ---- Lists ----------------------------------------------------------------------------------

  async users(query: UserQueryDto) {
    const db = this.db.orm.public;
    let rows = await db.User.all();
    if (query.status === 'admin') rows = rows.filter((u) => u.role === 'admin');
    else if (query.status) rows = rows.filter((u) => u.status === query.status);
    const names = await this.names(rows.map((u) => u.id));
    rows = rows.filter((u) => matches(query.q, u.email, names.get(u.id))).sort(newestFirst);
    const page = paginate(rows, query.page);
    return { ...page, results: await this.userEntities(page.results) };
  }

  async user(id: string): Promise<AdminUserEntity> {
    const row = await this.db.orm.public.User.where({ id }).first();
    if (!row) throw new NotFoundException('Account not found');
    return (await this.userEntities([row]))[0]!;
  }

  async shops(query: ShopQueryDto) {
    const db = this.db.orm.public;
    let rows = await db.ProviderProfile.all();
    if (query.status) rows = rows.filter((s) => s.status === query.status);
    const owners = await this.people(rows.map((s) => s.ownerId));
    rows = rows.filter((s) => matches(query.q, s.name, owners.get(s.ownerId)?.email, owners.get(s.ownerId)?.fullName)).sort(newestFirst);
    const page = paginate(rows, query.page);
    return { ...page, results: await this.shopEntities(page.results) };
  }

  async items(query: ItemQueryDto) {
    const db = this.db.orm.public;
    let rows = await db.Item.all();
    if (query.status) rows = rows.filter((i) => i.status === query.status);
    const shops = await this.shopRefs(rows.map((i) => i.providerId));
    rows = rows.filter((i) => matches(query.q, i.name, shops.get(i.providerId)?.name)).sort(newestFirst);
    const page = paginate(rows, query.page);
    return { ...page, results: await this.itemEntities(page.results) };
  }

  async reviews(query: ReviewQueryDto) {
    const db = this.db.orm.public;
    let rows = await db.Review.all();
    if (query.status) rows = rows.filter((r) => (query.status === 'hidden' ? r.hiddenAt !== null : r.hiddenAt === null));
    const [shops, authors] = await Promise.all([this.shopRefs(rows.map((r) => r.providerId)), this.people(rows.map((r) => r.authorId))]);
    rows = rows.filter((r) => matches(query.q, r.comment, shops.get(r.providerId)?.name, authors.get(r.authorId)?.fullName)).sort(newestFirst);
    const page = paginate(rows, query.page);
    return { ...page, results: await this.reviewEntities(page.results) };
  }

  async reports(query: ReportQueryDto) {
    const db = this.db.orm.public;
    let rows = await db.Report.all();
    // Open work first by default; a status filter shows that status only.
    rows = query.status ? rows.filter((r) => r.status === query.status) : rows.filter((r) => OPEN_REPORTS.includes(r.status));
    const entities = await this.reportEntities(rows.sort(newestFirst));
    const found = entities.filter((r) => matches(query.q, r.target.label, r.target.detail, r.reporter.fullName, r.reporter.email, r.details));
    return paginate(found, query.page);
  }

  async rentals(query: RentalQueryDto) {
    const entities = await this.rentalEntities((await this.db.orm.public.RentalRequest.all()).sort(newestFirst));
    const found = entities.filter((r) => (!query.status || r.state === query.status) && matches(query.q, r.itemName, r.shop.name, r.renter.fullName, r.renter.email));
    return paginate(found, query.page);
  }

  // ---- Accounts (ADMIN-06) --------------------------------------------------------------------

  /** Suspends the account and its open shops; it is signed out at once and cannot sign in. */
  async suspendUser(adminId: string, id: string, note: string): Promise<AdminUserEntity> {
    if (id === adminId) throw new BadRequestException("You can't suspend your own account.");
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const user = await db.User.where({ id }).forUpdate().first();
      if (!user) throw new NotFoundException('Account not found');
      if (user.role === 'admin') throw new ForbiddenException("Admin accounts can't be suspended here.");
      if (user.status !== 'active') throw new ConflictException(`This account is already ${user.status}.`);
      await db.User.where({ id }).update({ status: 'suspended' });
      await db.RefreshToken.where({ userId: id }).where((t) => t.revokedAt.isNull()).updateAll({ revokedAt: new Date() });
      await forgetDevices(tx, id);
      await this.log(tx, adminId, 'user.suspend', 'user', id, note);
      for (const shop of await db.ProviderProfile.where({ ownerId: id }).where((s) => s.status.in(['active', 'paused'])).all()) {
        await db.ProviderProfile.where({ id: shop.id }).update({ status: 'suspended' });
        await this.log(tx, adminId, 'shop.suspend', 'provider', shop.id, `With the owner's account: ${note}`);
        await this.cancelOpenRequests(tx, adminId, { shopId: shop.id });
      }
      await this.cancelOpenRequests(tx, adminId, { renterId: id });
    });
    return this.user(id);
  }

  /** Lets the account sign in again. Its shops stay suspended until reactivated one by one. */
  async reactivateUser(adminId: string, id: string, note: string | null): Promise<AdminUserEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const user = await db.User.where({ id }).forUpdate().first();
      if (!user) throw new NotFoundException('Account not found');
      if (user.status !== 'suspended') throw new ConflictException('Only suspended accounts can be reactivated.');
      await db.User.where({ id }).update({ status: 'active' });
      await this.log(tx, adminId, 'user.reactivate', 'user', id, note);
    });
    return this.user(id);
  }

  // ---- Shops (ADMIN-03) -----------------------------------------------------------------------

  async suspendShop(adminId: string, id: string, note: string): Promise<AdminShopEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const shop = await db.ProviderProfile.where({ id }).forUpdate().first();
      if (!shop) throw new NotFoundException('Shop not found');
      if (!['active', 'paused'].includes(shop.status)) throw new ConflictException(`This shop is already ${shop.status}.`);
      await db.ProviderProfile.where({ id }).update({ status: 'suspended' });
      await this.log(tx, adminId, 'shop.suspend', 'provider', id, note);
      await this.cancelOpenRequests(tx, adminId, { shopId: id });
      await this.notifications.notify(tx, [
        { userId: shop.ownerId, type: 'shop.suspended', title: `${shop.name} was suspended`, body: `Renters can't see your shop or its listings. Reason: ${note}` },
      ]);
    });
    return this.shop(id);
  }

  async reactivateShop(adminId: string, id: string, note: string | null): Promise<AdminShopEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const shop = await db.ProviderProfile.where({ id }).forUpdate().first();
      if (!shop) throw new NotFoundException('Shop not found');
      if (shop.status !== 'suspended') throw new ConflictException('Only suspended shops can be reactivated.');
      const owner = await db.User.where({ id: shop.ownerId }).first();
      if (owner?.status !== 'active') throw new ConflictException("Reactivate the owner's account first.");
      await db.ProviderProfile.where({ id }).update({ status: 'active' });
      await this.log(tx, adminId, 'shop.reactivate', 'provider', id, note);
      await this.notifications.notify(tx, [
        { userId: shop.ownerId, type: 'shop.reactivated', title: `${shop.name} is open again`, body: 'Renters can see your shop and its listings again.', link: '/app/owner' },
      ]);
    });
    return this.shop(id);
  }

  private async shop(id: string): Promise<AdminShopEntity> {
    const row = await this.db.orm.public.ProviderProfile.where({ id }).first();
    if (!row) throw new NotFoundException('Shop not found');
    return (await this.shopEntities([row]))[0]!;
  }

  // ---- Listings (ADMIN-04) --------------------------------------------------------------------

  async hideItem(adminId: string, id: string, note: string): Promise<AdminItemEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const item = await db.Item.where({ id }).forUpdate().first();
      if (!item) throw new NotFoundException('Listing not found');
      if (item.status === 'hidden') throw new ConflictException('This listing is already hidden.');
      await db.Item.where({ id }).update({ status: 'hidden' });
      await this.log(tx, adminId, 'item.hide', 'item', id, note);
      const shop = await db.ProviderProfile.where({ id: item.providerId }).first();
      if (shop) {
        await this.notifications.notify(tx, [
          { userId: shop.ownerId, type: 'listing.hidden', title: `${item.name} was hidden`, body: `Renters can't see this listing. Reason: ${note}`, link: `/app/owner/items/${id}` },
        ]);
      }
    });
    return this.item(id);
  }

  /** Back to a draft: nothing goes public again until the owner publishes it. */
  async restoreItem(adminId: string, id: string, note: string | null): Promise<AdminItemEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const item = await db.Item.where({ id }).forUpdate().first();
      if (!item) throw new NotFoundException('Listing not found');
      if (item.status !== 'hidden') throw new ConflictException('Only hidden listings can be restored.');
      await db.Item.where({ id }).update({ status: 'draft' });
      await this.log(tx, adminId, 'item.restore', 'item', id, note);
      const shop = await db.ProviderProfile.where({ id: item.providerId }).first();
      if (shop) {
        await this.notifications.notify(tx, [
          { userId: shop.ownerId, type: 'listing.restored', title: `${item.name} is no longer hidden`, body: 'It is a draft now. Publish it when it is ready.', link: `/app/owner/items/${id}` },
        ]);
      }
    });
    return this.item(id);
  }

  private async item(id: string): Promise<AdminItemEntity> {
    const row = await this.db.orm.public.Item.where({ id }).first();
    if (!row) throw new NotFoundException('Listing not found');
    return (await this.itemEntities([row]))[0]!;
  }

  // ---- Reviews (REP-05) -----------------------------------------------------------------------

  async hideReview(adminId: string, id: string, note: string): Promise<AdminReviewEntity> {
    return this.setReviewHidden(adminId, id, true, note);
  }

  async restoreReview(adminId: string, id: string, note: string | null): Promise<AdminReviewEntity> {
    return this.setReviewHidden(adminId, id, false, note);
  }

  private async setReviewHidden(adminId: string, id: string, hide: boolean, note: string | null): Promise<AdminReviewEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const review = await db.Review.where({ id }).forUpdate().first();
      if (!review) throw new NotFoundException('Review not found');
      if ((review.hiddenAt !== null) === hide) throw new ConflictException(hide ? 'This review is already hidden.' : 'This review is not hidden.');
      await db.Review.where({ id }).update({ hiddenAt: hide ? new Date() : null });
      await this.log(tx, adminId, hide ? 'review.hide' : 'review.restore', 'review', id, note);
    });
    const row = await this.db.orm.public.Review.where({ id }).first();
    return (await this.reviewEntities([row!]))[0]!;
  }

  // ---- Reports (ADMIN-05) ---------------------------------------------------------------------

  /** Open → reviewing → resolved or dismissed. Closing tells the reporter, without saying what was done. */
  async updateReport(adminId: string, id: string, status: 'reviewing' | 'resolved' | 'dismissed', note: string | null): Promise<AdminReportEntity> {
    await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const report = await db.Report.where({ id }).forUpdate().first();
      if (!report) throw new NotFoundException('Report not found');
      if (!OPEN_REPORTS.includes(report.status)) throw new ConflictException(`This report is already ${report.status}.`);
      if (report.status === status) throw new ConflictException(`This report is already ${status}.`);
      const closing = status !== 'reviewing';
      await db.Report.where({ id }).update({ status, resolvedAt: closing ? new Date() : null });
      await this.log(tx, adminId, `report.${status}`, 'report', id, note);
      if (closing) {
        await this.notifications.notify(tx, [
          { userId: report.reporterId, type: 'report.closed', title: 'We reviewed your report', body: 'Thanks for helping keep Renta safe. Our team has looked into it.' },
        ]);
      }
    });
    const row = await this.db.orm.public.Report.where({ id }).first();
    return (await this.reportEntities([row!]))[0]!;
  }

  /**
   * Cancels the open requests of a suspended renter or shop: pending or accepted, with the item
   * not handed over yet. The other side is told, without the reason. Rentals with the item out stay
   * open so its return can still be recorded.
   */
  private async cancelOpenRequests(client: Client, adminId: string, whose: { renterId: string } | { shopId: string }) {
    const db = client.orm.public;
    let query = db.RentalRequest.where((r) => r.status.in(['PENDING', 'ACCEPTED']));
    if ('renterId' in whose) {
      query = query.where({ renterId: whose.renterId });
    } else {
      const items = await db.Item.where({ providerId: whose.shopId }).select('id').all();
      if (items.length === 0) return;
      query = query.where((r) => r.itemId.in(items.map((i) => i.id)));
    }
    for (const request of await query.forUpdate().all()) {
      const rental = await db.Rental.where({ rentalRequestId: request.id }).first();
      if (rental && !OPEN_RENTAL_STATUSES.includes(rental.status)) continue;
      await db.RentalRequest.where({ id: request.id }).update({ status: 'CANCELLED' });
      await db.RentalRequestEvent.create({ rentalRequestId: request.id, status: 'CANCELLED', actorId: adminId });
      if (rental) await db.Rental.where({ id: rental.id }).update({ status: 'CANCELLED' });
      const p = await this.notifications.parties(client, request.id);
      const renterGone = 'renterId' in whose;
      await this.notifications.notify(client, [
        renterGone
          ? { userId: p.ownerId, type: 'request.cancelled', title: `A request for ${p.itemName} was cancelled`, body: "The renter's account is no longer active, so Renta cancelled the request. The dates are free again.", link: p.link }
          : { userId: p.renterId, type: 'request.cancelled', title: `Your request for ${p.itemName} was cancelled`, body: `${p.shopName} is no longer available on Renta, so the request was cancelled.`, link: p.link },
      ]);
      await this.log(client, adminId, 'request.cancel', 'rental', request.id, renterGone ? 'The renter was suspended.' : `${p.shopName} was suspended.`);
    }
  }

  // ---- Building rows --------------------------------------------------------------------------

  private async log(client: Client, adminId: string, action: string, targetType: AuditTarget, targetId: string, note: string | null) {
    await client.orm.public.AdminAuditLog.create({ adminId, action, targetType, targetId, note });
  }

  private async names(userIds: string[]): Promise<Map<string, string>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    const profiles = await this.db.orm.public.UserProfile.where((p) => p.userId.in(ids)).all();
    return new Map(profiles.map((p) => [p.userId, p.fullName]));
  }

  private async people(userIds: string[]): Promise<Map<string, PersonRef>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    const [users, names] = await Promise.all([this.db.orm.public.User.where((u) => u.id.in(ids)).all(), this.names(ids)]);
    return new Map(users.map((u) => [u.id, { id: u.id, email: u.email, status: u.status, fullName: names.get(u.id) ?? u.email.split('@')[0]! }]));
  }

  private async shopRefs(shopIds: string[]): Promise<Map<string, ShopRef & { ownerId: string }>> {
    const ids = [...new Set(shopIds)];
    if (ids.length === 0) return new Map();
    const shops = await this.db.orm.public.ProviderProfile.where((s) => s.id.in(ids)).all();
    return new Map(shops.map((s) => [s.id, { id: s.id, name: s.name, status: s.status, ownerId: s.ownerId }]));
  }

  private async userEntities(rows: { id: string; email: string; role: string; status: string; createdAt: Date }[]): Promise<AdminUserEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const ids = rows.map((u) => u.id);
    const [names, shops, reports] = await Promise.all([this.names(ids), db.ProviderProfile.where((s) => s.ownerId.in(ids)).all(), db.Report.where((r) => r.status.in(OPEN_REPORTS)).all()]);
    // Reports about a person count those about them, their shops and the messages they sent.
    const messageIds = reports.filter((r) => r.targetType === 'message').map((r) => r.targetId);
    const messages = messageIds.length ? await db.Message.where((m) => m.id.in(messageIds)).all() : [];
    return rows.map((u) => {
      const own = shops.filter((s) => s.ownerId === u.id);
      const about = new Set([u.id, ...own.map((s) => s.id), ...messages.filter((m) => m.senderId === u.id).map((m) => m.id)]);
      return {
        id: u.id,
        email: u.email,
        fullName: names.get(u.id) ?? u.email.split('@')[0]!,
        role: u.role,
        status: u.status,
        shops: own.map((s) => ({ id: s.id, name: s.name, status: s.status })),
        openReports: reports.filter((r) => about.has(r.targetId)).length,
        createdAt: u.createdAt,
      };
    });
  }

  private async shopEntities(rows: { id: string; name: string; status: string; providerType: string; ownerId: string; createdAt: Date }[]): Promise<AdminShopEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const ids = rows.map((s) => s.id);
    const [owners, locations, items] = await Promise.all([
      this.people(rows.map((s) => s.ownerId)),
      db.ProviderLocation.where((l) => l.providerId.in(ids)).all(),
      db.Item.where((i) => i.providerId.in(ids)).select('providerId').all(),
    ]);
    return rows.map((s) => {
      const location = locations.find((l) => l.providerId === s.id);
      return {
        id: s.id,
        name: s.name,
        status: s.status,
        providerType: s.providerType,
        area: location ? [location.city, location.province].filter(Boolean).join(', ') : null,
        owner: owners.get(s.ownerId)!,
        listings: items.filter((i) => i.providerId === s.id).length,
        createdAt: s.createdAt,
      };
    });
  }

  private async itemEntities(rows: { id: string; name: string; status: string; rentalRate: MoneyInput; rateUnit: string; providerId: string; createdAt: Date }[]): Promise<AdminItemEntity[]> {
    const shops = await this.shopRefs(rows.map((i) => i.providerId));
    return rows.map((i) => {
      const { ownerId: _ownerId, ...shop } = shops.get(i.providerId)!;
      return { id: i.id, name: i.name, status: i.status, rentalRate: toMoneyString(i.rentalRate), rateUnit: i.rateUnit, shop, createdAt: i.createdAt };
    });
  }

  private async reviewEntities(rows: { id: string; rating: number; comment: string | null; hiddenAt: Date | null; authorId: string; providerId: string; createdAt: Date }[]): Promise<AdminReviewEntity[]> {
    const [shops, authors] = await Promise.all([this.shopRefs(rows.map((r) => r.providerId)), this.people(rows.map((r) => r.authorId))]);
    return rows.map((r) => {
      const { ownerId: _ownerId, ...shop } = shops.get(r.providerId)!;
      return { id: r.id, rating: r.rating, comment: r.comment, hiddenAt: r.hiddenAt, author: authors.get(r.authorId)!, shop, createdAt: r.createdAt };
    });
  }

  private async rentalEntities(rows: { id: string; itemId: string; renterId: string; status: string; startsAt: Date; endsAt: Date; createdAt: Date }[]): Promise<AdminRentalEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const [items, rentals, renters] = await Promise.all([
      db.Item.where((i) => i.id.in([...new Set(rows.map((r) => r.itemId))])).all(),
      db.Rental.where((r) => r.rentalRequestId.in(rows.map((row) => row.id))).all(),
      this.people(rows.map((r) => r.renterId)),
    ]);
    const shops = await this.shopRefs(items.map((i) => i.providerId));
    return rows.map((r) => {
      const item = items.find((i) => i.id === r.itemId);
      const { ownerId: _ownerId, ...shop } = shops.get(item?.providerId ?? '') ?? { id: '', name: REMOVED, status: 'deactivated', ownerId: '' };
      return {
        id: r.id,
        state: rentals.find((rental) => rental.rentalRequestId === r.id)?.status ?? r.status,
        startsAt: r.startsAt,
        endsAt: r.endsAt,
        itemName: item?.name ?? REMOVED,
        shop,
        renter: renters.get(r.renterId)!,
        createdAt: r.createdAt,
      };
    });
  }

  private async reportEntities(
    rows: { id: string; reporterId: string; targetType: string; targetId: string; reason: string; details: string | null; status: string; resolvedAt: Date | null; createdAt: Date }[],
  ): Promise<AdminReportEntity[]> {
    if (rows.length === 0) return [];
    const [reporters, open] = await Promise.all([this.people(rows.map((r) => r.reporterId)), this.db.orm.public.Report.where((r) => r.status.in(OPEN_REPORTS)).all()]);
    const result: AdminReportEntity[] = [];
    for (const r of rows) {
      const { target, subject } = await this.describe(r.targetType, r.targetId);
      result.push({
        id: r.id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        reporter: reporters.get(r.reporterId)!,
        target,
        subject,
        openOnTarget: open.filter((o) => o.targetType === r.targetType && o.targetId === r.targetId).length,
        resolvedAt: r.resolvedAt,
        createdAt: r.createdAt,
      });
    }
    return result;
  }

  /** What a report points at, in words, and what an admin could hide or suspend for it. */
  private async describe(type: string, id: string): Promise<{ target: ReportTargetEntity; subject: ModerationSubject | null }> {
    const db = this.db.orm.public;
    const target = (label: string, detail: string | null = null) => ({ type, id, label, detail });
    switch (type) {
      case 'item': {
        const item = await db.Item.where({ id }).first();
        if (!item) break;
        const shop = await db.ProviderProfile.where({ id: item.providerId }).first();
        return { target: target(item.name, shop?.name ?? null), subject: { type: 'item', id, label: item.name, status: item.status } };
      }
      case 'provider': {
        const shop = await db.ProviderProfile.where({ id }).first();
        if (!shop) break;
        return { target: target(shop.name), subject: { type: 'provider', id, label: shop.name, status: shop.status } };
      }
      case 'user': {
        const person = (await this.people([id])).get(id);
        if (!person) break;
        return { target: target(person.fullName, person.email), subject: { type: 'user', id, label: person.fullName, status: person.status } };
      }
      case 'message': {
        // Admins may read a reported message for moderation (PRD business rule 13).
        const message = await db.Message.where({ id }).first();
        if (!message) break;
        const sender = (await this.people([message.senderId])).get(message.senderId);
        const name = sender?.fullName ?? REMOVED;
        return {
          target: target(`Message from ${name}`, excerpt(message.body)),
          subject: sender ? { type: 'user', id: sender.id, label: sender.fullName, status: sender.status } : null,
        };
      }
      case 'rental': {
        const [rental] = await this.rentalEntities(await db.RentalRequest.where({ id }).all());
        if (!rental) break;
        return { target: target(`Rental of ${rental.itemName}`, `${rental.renter.fullName} with ${rental.shop.name}`), subject: null };
      }
    }
    return { target: target(REMOVED), subject: null };
  }

  private async auditEntries(rows: { id: string; adminId: string; action: string; targetType: string; targetId: string; note: string | null; createdAt: Date }[]): Promise<AuditEntryEntity[]> {
    if (rows.length === 0) return [];
    const db = this.db.orm.public;
    const ofType = (type: string) => [...new Set(rows.filter((r) => r.targetType === type).map((r) => r.targetId))];
    const [admins, users, shops, items, reviews] = await Promise.all([
      this.names(rows.map((r) => r.adminId)),
      this.names(ofType('user')),
      this.shopRefs(ofType('provider')),
      ofType('item').length ? db.Item.where((i) => i.id.in(ofType('item'))).all() : [],
      ofType('review').length ? db.Review.where((r) => r.id.in(ofType('review'))).all() : [],
    ]);
    const reviewShops = await this.shopRefs(reviews.map((r) => r.providerId));
    const rentals = new Map((await this.rentalEntities(ofType('rental').length ? await db.RentalRequest.where((r) => r.id.in(ofType('rental'))).all() : [])).map((r) => [r.id, `Rental of ${r.itemName} by ${r.renter.fullName}`]));
    const reports = ofType('report').length ? await db.Report.where((r) => r.id.in(ofType('report'))).all() : [];
    const reported = new Map<string, string>();
    for (const report of reports) reported.set(report.id, `Report on ${(await this.describe(report.targetType, report.targetId)).target.label}`);
    const label = (type: string, id: string): string => {
      if (type === 'user') return users.get(id) ?? REMOVED;
      if (type === 'provider') return shops.get(id)?.name ?? REMOVED;
      if (type === 'item') return items.find((i) => i.id === id)?.name ?? REMOVED;
      if (type === 'review') {
        const review = reviews.find((r) => r.id === id);
        return review ? `${review.rating}-star review of ${reviewShops.get(review.providerId)?.name ?? REMOVED}` : REMOVED;
      }
      if (type === 'rental') return rentals.get(id) ?? REMOVED;
      return reported.get(id) ?? REMOVED;
    };
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      targetType: r.targetType,
      targetId: r.targetId,
      targetLabel: label(r.targetType, r.targetId),
      note: r.note,
      adminName: admins.get(r.adminId) ?? 'An admin',
      createdAt: r.createdAt,
    }));
  }
}
