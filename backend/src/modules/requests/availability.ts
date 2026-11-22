import { ConflictException } from '@nestjs/common';
import { overlaps } from '../../common/rental.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

type Client = Pick<PrismaService['db'], 'orm'>;
interface Period {
  startsAt: Date;
  endsAt: Date;
}

/**
 * The period each accepted request of an item holds: its latest agreement version when it has
 * one (the dates may have been changed there), otherwise the dates it was requested for.
 */
export async function heldPeriods(client: Client, itemId: string): Promise<(Period & { requestId: string })[]> {
  const db = client.orm.public;
  const accepted = await db.RentalRequest.where({ itemId, status: 'ACCEPTED' }).all();
  if (accepted.length === 0) return [];
  const [agreements, rentals] = await Promise.all([
    db.RentalAgreement.where((a) => a.rentalRequestId.in(accepted.map((r) => r.id))).all(),
    db.Rental.where((r) => r.rentalRequestId.in(accepted.map((r) => r.id))).all(),
  ]);
  return accepted
    .filter((request) => rentals.find((r) => r.rentalRequestId === request.id)?.status !== 'CANCELLED')
    .map((request) => {
      const latest = agreements.filter((a) => a.rentalRequestId === request.id).sort((a, b) => b.version - a.version)[0];
      return { requestId: request.id, startsAt: latest?.startsAt ?? request.startsAt, endsAt: latest?.endsAt ?? request.endsAt };
    });
}

/**
 * The period must not touch the owner's blocked dates or another accepted request of the item
 * (PRD RENT-08, business rule 12). Callers hold a lock on the item row.
 */
export async function assertPeriodFree(client: Client, itemId: string, period: Period, ignoreRequestId?: string) {
  const [blocks, held] = await Promise.all([client.orm.public.ItemAvailability.where({ itemId }).all(), heldPeriods(client, itemId)]);
  if (blocks.some((block) => overlaps(block, period))) {
    throw new ConflictException('The owner has blocked some of these dates. Choose other dates.');
  }
  if (held.some((other) => other.requestId !== ignoreRequestId && overlaps(other, period))) {
    throw new ConflictException('These dates are already booked. Choose other dates.');
  }
}
