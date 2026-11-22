import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { formatPeso, toMoneyString } from '../../common/money.js';
import { estimate, type RateUnit } from '../../common/rental.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { assertPeriodFree } from './availability.js';
import type { AcknowledgeAgreementDto, ReviseAgreementDto } from './dto/agreement.dto.js';
import type { AgreementEntity, AgreementVersionEntity } from './entities/agreement.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

interface AgreementRow {
  version: number;
  startsAt: Date;
  endsAt: Date;
  rentalRate: unknown;
  rateUnit: string;
  estimatedTotal: unknown;
  depositTerms: string | null;
  meetingArrangement: string | null;
  conditionNotes: string | null;
  returnArrangement: string | null;
  terms: string | null;
  proposedById: string | null;
  renterAckAt: Date | null;
  ownerAckAt: Date | null;
  createdAt: Date;
}

/** Until the item is handed over, the details can still change and be agreed again. */
export const OPEN_RENTAL_STATUSES = ['AGREEMENT_PENDING', 'AGREEMENT_CONFIRMED'];
const CLOCK_SLACK_MS = 60_000;
const MAX_LEAD_MS = 365 * 24 * 3_600_000;
const FIELDS = ['depositTerms', 'meetingArrangement', 'conditionNotes', 'returnArrangement', 'terms'] as const;

/**
 * Agreement confirmation (PRD 5.8). Accepting a request drafts version 1 from the request and
 * the item. Either side can propose a new version; versions are only added, never changed, so
 * earlier acknowledgments stay on record. The agreement is confirmed when both sides acknowledged
 * the latest version (AGR-05). Renta records the details; payment and handover happen directly
 * between the parties (AGR-08).
 */
@Injectable()
export class AgreementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private get db() {
    return this.prisma.db;
  }

  /** Version 1 and the rental record for an accepted request, unless they exist. Call inside a transaction. */
  async ensureDraft(client: Client, requestId: string): Promise<void> {
    const db = client.orm.public;
    if (await db.RentalAgreement.where({ rentalRequestId: requestId }).first()) return;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    if (!request || !item) throw new NotFoundException('Request not found');
    const rate = toMoneyString(item.rentalRate);
    const deposit = [item.depositAmount !== null ? `${formatPeso(item.depositAmount)} refundable deposit` : null, item.depositTerms].filter(Boolean).join('. ');
    await db.RentalAgreement.create({
      rentalRequestId: request.id,
      version: 1,
      startsAt: request.startsAt,
      endsAt: request.endsAt,
      rentalRate: rate,
      rateUnit: item.rateUnit,
      estimatedTotal: estimate(rate, item.rateUnit as RateUnit, request.startsAt, request.endsAt).total,
      depositTerms: deposit || null,
      conditionNotes: item.conditions,
      proposedById: null,
    });
    if (!(await db.Rental.where({ rentalRequestId: request.id }).first())) {
      await db.Rental.create({ rentalRequestId: request.id, status: 'AGREEMENT_PENDING' });
    }
  }

  async get(viewerId: string, requestId: string): Promise<AgreementEntity> {
    const context = await this.context(this.db, viewerId, requestId);
    // Requests accepted before agreements existed get their draft on first view.
    if (context.request.status === 'ACCEPTED' && !(await this.db.orm.public.RentalAgreement.where({ rentalRequestId: requestId }).first())) {
      await this.db.transaction(async (tx) => {
        await tx.orm.public.Item.where({ id: context.request.itemId }).forUpdate().first();
        await this.ensureDraft(tx, requestId);
      });
    }
    return this.toEntity(viewerId, requestId);
  }

  async revise(viewerId: string, requestId: string, dto: ReviseAgreementDto): Promise<AgreementEntity> {
    const now = Date.now();
    if (dto.endsAt.getTime() <= dto.startsAt.getTime()) {
      throw new BadRequestException({ message: 'Return must be after pickup.', errors: ['endsAt must be after startsAt'] });
    }
    if (dto.startsAt.getTime() < now - CLOCK_SLACK_MS) {
      throw new BadRequestException({ message: 'Pickup must be in the future.', errors: ['startsAt must be in the future'] });
    }
    if (dto.startsAt.getTime() > now + MAX_LEAD_MS) {
      throw new BadRequestException({ message: 'Pickup can be at most a year ahead.', errors: ['startsAt must be within 365 days'] });
    }

    await this.db.transaction(async (tx) => {
      const { request, rental, latest } = await this.openForChanges(tx, viewerId, requestId);
      const proposed = {
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        rentalRate: toMoneyString(dto.rentalRate),
        rateUnit: dto.rateUnit,
        ...Object.fromEntries(FIELDS.map((field) => [field, dto[field] ?? null])),
      } as Pick<AgreementRow, 'startsAt' | 'endsAt' | 'rateUnit' | (typeof FIELDS)[number]> & { rentalRate: string };
      if (this.sameDetails(latest, proposed)) throw new ConflictException('Nothing changed. Edit a detail to propose a new version.');
      await assertPeriodFree(tx, request.itemId, proposed, request.id);

      await tx.orm.public.RentalAgreement.create({
        rentalRequestId: request.id,
        version: latest.version + 1,
        ...proposed,
        estimatedTotal: estimate(proposed.rentalRate, proposed.rateUnit as RateUnit, proposed.startsAt, proposed.endsAt).total,
        proposedById: viewerId,
      });
      // A new version needs both acknowledgments again (AGR-06).
      if (rental.status !== 'AGREEMENT_PENDING') await tx.orm.public.Rental.where({ id: rental.id }).update({ status: 'AGREEMENT_PENDING' });
      const p = await this.notifications.parties(tx, request.id);
      const viewerIsRenter = viewerId === p.renterId;
      await this.notifications.notify(tx, [
        {
          userId: viewerIsRenter ? p.ownerId : p.renterId,
          type: 'agreement.revised',
          title: `${viewerIsRenter ? p.renterName : p.shopName} proposed changes to the agreement`,
          body: `Version ${latest.version + 1} for ${p.itemName} needs your agreement.`,
          link: p.link,
        },
      ]);
    });
    return this.toEntity(viewerId, requestId);
  }

  async acknowledge(viewerId: string, requestId: string, dto: AcknowledgeAgreementDto): Promise<AgreementEntity> {
    await this.db.transaction(async (tx) => {
      const { role, rental, latest } = await this.openForChanges(tx, viewerId, requestId);
      if (dto.version !== latest.version) {
        throw new ConflictException(`The details changed: version ${latest.version} is the current one. Review it before agreeing.`);
      }
      const already = role === 'renter' ? latest.renterAckAt : latest.ownerAckAt;
      if (already) return; // agreeing twice changes nothing and keeps the first time
      const at = new Date();
      await tx.orm.public.RentalAgreement.where({ rentalRequestId: requestId, version: latest.version }).update(role === 'renter' ? { renterAckAt: at } : { ownerAckAt: at });
      const other = role === 'renter' ? latest.ownerAckAt : latest.renterAckAt;
      if (other) {
        await tx.orm.public.Rental.where({ id: rental.id }).update({ status: 'AGREEMENT_CONFIRMED' });
        // Both sides hear that it is confirmed (PRD NOTIF-04).
        const p = await this.notifications.parties(tx, requestId);
        const title = `Agreement confirmed for ${p.itemName}`;
        await this.notifications.notify(tx, [
          { userId: p.renterId, type: 'agreement.confirmed', title, body: `You and ${p.shopName} agreed to version ${latest.version}. Meet as agreed for the pickup.`, link: p.link },
          { userId: p.ownerId, type: 'agreement.confirmed', title, body: `You and ${p.renterName} agreed to version ${latest.version}. Record the handover at pickup.`, link: p.link },
        ]);
      }
    });
    return this.toEntity(viewerId, requestId);
  }

  /** The request, with the viewer's side. Anyone who is neither side gets a 404. */
  private async context(client: Client, viewerId: string, requestId: string) {
    const db = client.orm.public;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
    if (!request || !item || !shop) throw new NotFoundException('Request not found');
    const role = request.renterId === viewerId ? 'renter' : shop.ownerId === viewerId ? 'owner' : null;
    if (!role) throw new NotFoundException('Request not found');
    return { request, item, shop, role: role as 'renter' | 'owner' };
  }

  /** Locks the item (as requests do), then checks the agreement can still change. */
  private async openForChanges(client: Client, viewerId: string, requestId: string) {
    const found = await client.orm.public.RentalRequest.where({ id: requestId }).first();
    if (found) await client.orm.public.Item.where({ id: found.itemId }).forUpdate().first();
    const context = await this.context(client, viewerId, requestId);
    if (context.request.status === 'ACCEPTED') await this.ensureDraft(client, requestId);
    const rental = await client.orm.public.Rental.where({ rentalRequestId: requestId }).first();
    if (context.request.status !== 'ACCEPTED' || !rental || !OPEN_RENTAL_STATUSES.includes(rental.status)) {
      throw new ConflictException('This agreement can no longer change.');
    }
    const latest = (await client.orm.public.RentalAgreement.where({ rentalRequestId: requestId }).orderBy((a) => a.version.desc()).first())!;
    return { ...context, rental, latest };
  }

  private sameDetails(a: AgreementRow, b: Pick<AgreementRow, 'startsAt' | 'endsAt' | 'rateUnit' | (typeof FIELDS)[number]> & { rentalRate: string }) {
    return (
      a.startsAt.getTime() === b.startsAt.getTime() &&
      a.endsAt.getTime() === b.endsAt.getTime() &&
      toMoneyString(a.rentalRate as string) === b.rentalRate &&
      a.rateUnit === b.rateUnit &&
      FIELDS.every((field) => (a[field] ?? null) === (b[field] ?? null))
    );
  }

  private async toEntity(viewerId: string, requestId: string): Promise<AgreementEntity> {
    const { request, role } = await this.context(this.db, viewerId, requestId);
    const db = this.db.orm.public;
    const [versions, rental] = await Promise.all([
      db.RentalAgreement.where({ rentalRequestId: requestId }).orderBy((a) => a.version.desc()).all(),
      db.Rental.where({ rentalRequestId: requestId }).first(),
    ]);
    if (versions.length === 0 || !rental) throw new NotFoundException('There is no agreement for this request yet.');
    const shown = versions.map((v) => this.toVersion(v, request.renterId));
    const current = shown[0]!;
    return {
      status: rental.status,
      confirmed: !!current.renterAckAt && !!current.ownerAckAt,
      canRevise: request.status === 'ACCEPTED' && OPEN_RENTAL_STATUSES.includes(rental.status),
      role,
      current,
      history: shown.slice(1),
    };
  }

  private toVersion(v: AgreementRow, renterId: string): AgreementVersionEntity {
    const rate = toMoneyString(v.rentalRate as string);
    return {
      version: v.version,
      startsAt: v.startsAt,
      endsAt: v.endsAt,
      rentalRate: rate,
      rateUnit: v.rateUnit,
      units: estimate(rate, v.rateUnit as RateUnit, v.startsAt, v.endsAt).units,
      estimatedTotal: toMoneyString((v.estimatedTotal ?? '0') as string),
      depositTerms: v.depositTerms,
      meetingArrangement: v.meetingArrangement,
      conditionNotes: v.conditionNotes,
      returnArrangement: v.returnArrangement,
      terms: v.terms,
      proposedBy: v.proposedById === null ? 'system' : v.proposedById === renterId ? 'renter' : 'owner',
      renterAckAt: v.renterAckAt,
      ownerAckAt: v.ownerAckAt,
      createdAt: v.createdAt,
    };
  }
}
