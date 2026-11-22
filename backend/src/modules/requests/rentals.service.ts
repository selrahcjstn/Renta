import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RentalEntity } from './entities/rental.entity.js';

type Client = Pick<PrismaService['db'], 'orm'>;

/** The item is with the renter. */
export const OUT_STATUSES = ['ITEM_RELEASED', 'ONGOING', 'OVERDUE', 'RETURN_PENDING'];
/** Finished, one way or the other: shown as history. */
export const CLOSED_RENTAL_STATUSES = ['COMPLETED', 'CANCELLED'];
/** Still out after the agreed return time counts as overdue. A renter's "I returned it" does not. */
const CAN_BE_OVERDUE = ['ITEM_RELEASED', 'ONGOING'];

export type RentalAction = 'handover' | 'receive' | 'acknowledge-return' | 'return';

interface RentalRow {
  id: string;
  rentalRequestId: string;
  status: string;
  releasedAt: Date | null;
  receivedAt: Date | null;
  returnedAt: Date | null;
  returnAckAt: Date | null;
  completedAt: Date | null;
}

/**
 * Rental tracking and handover (PRD 5.9). The owner records the handover and the return; the
 * renter can confirm receipt and the return, which never blocks the owner. Steps cannot be
 * skipped: no handover before both agreed, no completion before a handover (PRD 5.9 transitions).
 */
@Injectable()
export class RentalsService {
  private readonly logger = new Logger(RentalsService.name);

  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.db;
  }

  /** Flags rentals still out after the agreed return time (TRACK-08). Also runs before reads. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async flagOverdue(client: Client = this.db): Promise<number> {
    const db = client.orm.public;
    const out = await db.Rental.where((r) => r.status.in(CAN_BE_OVERDUE)).all();
    if (out.length === 0) return 0;
    const agreements = await db.RentalAgreement.where((a) => a.rentalRequestId.in(out.map((r) => r.rentalRequestId))).all();
    const now = Date.now();
    const late = out.filter((rental) => {
      const due = this.latest(agreements, rental.rentalRequestId)?.endsAt;
      return due !== undefined && due.getTime() < now;
    });
    if (late.length > 0) {
      await db.Rental.where((r) => r.id.in(late.map((l) => l.id))).where((r) => r.status.in(CAN_BE_OVERDUE)).updateAll({ status: 'OVERDUE' });
      this.logger.log(`Flagged ${late.length} overdue rentals`);
    }
    return late.length;
  }

  async get(viewerId: string, requestId: string): Promise<RentalEntity> {
    await this.flagOverdue();
    const { role } = await this.context(this.db, viewerId, requestId);
    const rental = await this.db.orm.public.Rental.where({ rentalRequestId: requestId }).first();
    if (!rental) throw new NotFoundException('There is no rental for this request yet.');
    return this.toEntity(rental, role);
  }

  async act(viewerId: string, requestId: string, action: RentalAction): Promise<RentalEntity> {
    await this.flagOverdue();
    const role = await this.db.transaction(async (tx) => {
      const db = tx.orm.public;
      const { role } = await this.context(tx, viewerId, requestId);
      const rental = await db.Rental.where({ rentalRequestId: requestId }).forUpdate().first();
      if (!rental) throw new ConflictException('There is no rental for this request yet.');
      const now = new Date();

      switch (action) {
        case 'handover':
          this.only(role, 'owner', 'Only the owner records the handover.');
          if (rental.status !== 'AGREEMENT_CONFIRMED') {
            throw new ConflictException(rental.status === 'AGREEMENT_PENDING' ? 'Both of you need to agree to the agreement before the handover.' : this.already(rental.status));
          }
          await db.Rental.where({ id: rental.id }).update({ status: 'ITEM_RELEASED', releasedAt: now });
          break;
        case 'receive':
          this.only(role, 'renter', 'Only the renter confirms receiving the item.');
          if (!OUT_STATUSES.includes(rental.status) || rental.receivedAt) throw new ConflictException(rental.receivedAt ? 'You already confirmed receiving the item.' : 'The owner has not recorded the handover yet.');
          await db.Rental.where({ id: rental.id }).update({ receivedAt: now, ...(rental.status === 'ITEM_RELEASED' ? { status: 'ONGOING' } : {}) });
          break;
        case 'acknowledge-return': {
          this.only(role, 'renter', 'Only the renter confirms the return.');
          if (rental.returnAckAt) throw new ConflictException('You already confirmed the return.');
          const before = ['ITEM_RELEASED', 'ONGOING', 'OVERDUE'].includes(rental.status);
          if (!before && rental.status !== 'COMPLETED') throw new ConflictException('The item has not been handed over yet.');
          // Before the owner records it, this tells them the item is back; afterwards it confirms their record.
          await db.Rental.where({ id: rental.id }).update({ returnAckAt: now, ...(before ? { status: 'RETURN_PENDING' } : {}) });
          break;
        }
        case 'return':
          this.only(role, 'owner', 'Only the owner records the return.');
          if (!OUT_STATUSES.includes(rental.status)) {
            throw new ConflictException(rental.status === 'COMPLETED' ? 'The return is already recorded.' : 'The item has not been handed over yet.');
          }
          await db.Rental.where({ id: rental.id }).update({ status: 'COMPLETED', returnedAt: now, completedAt: now });
          break;
      }
      return role;
    });
    const rental = (await this.db.orm.public.Rental.where({ rentalRequestId: requestId }).first())!;
    return this.toEntity(rental, role);
  }

  private only(role: 'renter' | 'owner', wanted: 'renter' | 'owner', message: string) {
    if (role !== wanted) throw new ForbiddenException(message);
  }

  private already(status: string) {
    return status === 'CANCELLED' ? 'This rental was cancelled.' : 'The handover is already recorded.';
  }

  private latest<T extends { rentalRequestId: string; version: number }>(agreements: T[], requestId: string): T | undefined {
    return agreements.filter((a) => a.rentalRequestId === requestId).sort((a, b) => b.version - a.version)[0];
  }

  private async context(client: Client, viewerId: string, requestId: string) {
    const db = client.orm.public;
    const request = await db.RentalRequest.where({ id: requestId }).first();
    const item = request ? await db.Item.where({ id: request.itemId }).first() : null;
    const shop = item ? await db.ProviderProfile.where({ id: item.providerId }).first() : null;
    const role = !request || !shop ? null : request.renterId === viewerId ? 'renter' : shop.ownerId === viewerId ? 'owner' : null;
    if (!role) throw new NotFoundException('Request not found');
    return { role: role as 'renter' | 'owner' };
  }

  private async toEntity(rental: RentalRow, role: 'renter' | 'owner'): Promise<RentalEntity> {
    const agreements = await this.db.orm.public.RentalAgreement.where({ rentalRequestId: rental.rentalRequestId }).all();
    const current = this.latest(agreements, rental.rentalRequestId);
    const confirmedAt = current?.renterAckAt && current.ownerAckAt ? new Date(Math.max(current.renterAckAt.getTime(), current.ownerAckAt.getTime())) : null;
    return {
      status: rental.status,
      role,
      dueAt: current?.endsAt ?? null,
      confirmedAt,
      releasedAt: rental.releasedAt,
      receivedAt: rental.receivedAt,
      returnAckAt: rental.returnAckAt,
      returnedAt: rental.returnedAt,
      completedAt: rental.completedAt,
      actions: this.actions(rental, role),
    };
  }

  /** What the viewer can do next; mirrors the checks in act(). */
  private actions(rental: RentalRow, role: 'renter' | 'owner'): RentalAction[] {
    if (role === 'owner') {
      if (rental.status === 'AGREEMENT_CONFIRMED') return ['handover'];
      return OUT_STATUSES.includes(rental.status) ? ['return'] : [];
    }
    const actions: RentalAction[] = [];
    if (OUT_STATUSES.includes(rental.status) && !rental.receivedAt) actions.push('receive');
    if (!rental.returnAckAt && ['ITEM_RELEASED', 'ONGOING', 'OVERDUE', 'COMPLETED'].includes(rental.status)) actions.push('acknowledge-return');
    return actions;
  }
}
