import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateReportDto, ReportTarget } from './dto/report.dto.js';
import type { ReportEntity } from './entities/report.entity.js';

/** Reports still waiting for an admin. */
const OPEN = ['open', 'reviewing'];
const PUBLIC_ITEM_STATUSES = ['active', 'unavailable'];

/**
 * Reports (PRD REP-03). Anyone signed in can report a public listing or shop; private things
 * (a message, a rental, the other person in one) only by the people involved. Nobody can report
 * themselves or their own shop. The reported side is not told. Admins handle reports (5.12).
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.db;
  }

  async create(reporterId: string, dto: CreateReportDto): Promise<ReportEntity> {
    await this.assertCanReport(reporterId, dto.targetType, dto.targetId);
    const db = this.db.orm.public;
    const open = await db.Report.where({ reporterId, targetType: dto.targetType, targetId: dto.targetId })
      .where((r) => r.status.in(OPEN))
      .first();
    if (open) throw new ConflictException('You already reported this. Our team is looking into it.');
    const report = await db.Report.create({ reporterId, targetType: dto.targetType, targetId: dto.targetId, reason: dto.reason, details: dto.details ?? null });
    return this.toEntity(report);
  }

  async mine(reporterId: string): Promise<ReportEntity[]> {
    const rows = await this.db.orm.public.Report.where({ reporterId }).orderBy((r) => r.createdAt.desc()).all();
    return rows.map((r) => this.toEntity(r));
  }

  private toEntity(r: { id: string; targetType: string; targetId: string; reason: string; details: string | null; status: string; createdAt: Date }): ReportEntity {
    return { id: r.id, targetType: r.targetType, targetId: r.targetId, reason: r.reason, details: r.details, status: r.status, createdAt: r.createdAt };
  }

  /** The target exists, the reporter may see it, and it is not their own. Otherwise a 404 or 400. */
  private async assertCanReport(reporterId: string, type: ReportTarget, id: string) {
    const db = this.db.orm.public;
    const notFound = () => new NotFoundException('There is nothing to report there.');
    const own = () => new BadRequestException({ message: "You can't report yourself or your own shop.", errors: ['targetId must not be your own'] });

    switch (type) {
      case 'item': {
        const item = await db.Item.where({ id }).first();
        const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
        if (!item || !shop || !PUBLIC_ITEM_STATUSES.includes(item.status)) throw notFound();
        if (shop.ownerId === reporterId) throw own();
        return;
      }
      case 'provider': {
        const shop = await db.ProviderProfile.where({ id }).first();
        if (!shop || shop.status === 'deactivated') throw notFound();
        if (shop.ownerId === reporterId) throw own();
        return;
      }
      case 'message': {
        // Only a participant who received it.
        const message = await db.Message.where({ id }).first();
        const participant = message ? await db.ConversationParticipant.where({ conversationId: message.conversationId, userId: reporterId }).first() : null;
        if (!message || !participant) throw notFound();
        if (message.senderId === reporterId) throw own();
        return;
      }
      case 'rental': {
        if (!(await this.sideOf(reporterId, id))) throw notFound();
        return;
      }
      case 'user': {
        // Someone the reporter has dealt with: a request or a conversation between them.
        if (id === reporterId) throw own();
        if (!(await this.haveDealt(reporterId, id))) throw notFound();
        return;
      }
    }
  }

  /** Which side of a rental request the user is on, if any. */
  private async sideOf(userId: string, requestId: string): Promise<'renter' | 'owner' | null> {
    const db = this.db.orm.public;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
    if (!request || !shop) return null;
    return request.renterId === userId ? 'renter' : shop.ownerId === userId ? 'owner' : null;
  }

  private async haveDealt(a: string, b: string): Promise<boolean> {
    const db = this.db.orm.public;
    const [aThreads, bThreads] = await Promise.all([db.ConversationParticipant.where({ userId: a }).all(), db.ConversationParticipant.where({ userId: b }).all()]);
    const shared = new Set(aThreads.map((p) => p.conversationId));
    if (bThreads.some((p) => shared.has(p.conversationId))) return true;
    // Or a rental request between them, either way round.
    for (const [renter, owner] of [[a, b], [b, a]] as const) {
      const shops = await db.ProviderProfile.where({ ownerId: owner }).all();
      if (shops.length === 0) continue;
      const items = await db.Item.where((i) => i.providerId.in(shops.map((s) => s.id))).all();
      if (items.length && (await db.RentalRequest.where({ renterId: renter }).where((r) => r.itemId.in(items.map((i) => i.id))).first())) return true;
    }
    return false;
  }
}
