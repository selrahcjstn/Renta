import { ApiProperty } from '@nestjs/swagger';

/** Shapes the admin dashboard reads (PRD 5.12). Admins see emails; nobody else does. */

export class PersonRef {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() fullName: string;
  @ApiProperty() email: string;
  @ApiProperty({ enum: ['active', 'suspended', 'deactivated'] }) status: string;
}

export class ShopRef {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['active', 'paused', 'deactivated', 'suspended'] }) status: string;
}

export class AuditEntryEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'item.hide' }) action: string;
  @ApiProperty({ enum: ['user', 'provider', 'item', 'review', 'report', 'rental'] }) targetType: string;
  @ApiProperty({ format: 'uuid' }) targetId: string;
  @ApiProperty({ description: 'What the target is called now, or "(removed)"' }) targetLabel: string;
  @ApiProperty({ nullable: true, type: String }) note: string | null;
  @ApiProperty({ description: "The admin's name" }) adminName: string;
  @ApiProperty() createdAt: Date;
}

class Counts {
  @ApiProperty() total: number;
  @ApiProperty() flagged: number;
}

export class AdminSummaryEntity {
  @ApiProperty({ description: 'total accounts, flagged = suspended' }) users: Counts;
  @ApiProperty({ description: 'total shops, flagged = suspended' }) shops: Counts;
  @ApiProperty({ description: 'total listings, flagged = hidden' }) listings: Counts;
  @ApiProperty({ description: 'total rental records, flagged = overdue' }) rentals: Counts;
  @ApiProperty({ description: 'Rentals with the item out now (released, ongoing, return pending, overdue)' }) rentalsOut: number;
  @ApiProperty({ description: 'Reports still open or under review' }) openReports: number;
  @ApiProperty({ type: AuditEntryEntity, isArray: true, description: 'The five latest admin actions' }) recentActions: AuditEntryEntity[];
}

export class AdminUserEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() email: string;
  @ApiProperty() fullName: string;
  @ApiProperty({ enum: ['renter', 'owner', 'admin'] }) role: string;
  @ApiProperty({ enum: ['active', 'suspended', 'deactivated'] }) status: string;
  @ApiProperty({ type: ShopRef, isArray: true }) shops: ShopRef[];
  @ApiProperty({ description: 'Reports about this person, their shops or their messages that are still open' }) openReports: number;
  @ApiProperty() createdAt: Date;
}

export class AdminShopEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['active', 'paused', 'deactivated', 'suspended'] }) status: string;
  @ApiProperty({ enum: ['individual', 'business'] }) providerType: string;
  @ApiProperty({ nullable: true, type: String, example: 'Malolos, Bulacan' }) area: string | null;
  @ApiProperty() owner: PersonRef;
  @ApiProperty() listings: number;
  @ApiProperty() createdAt: Date;
}

export class AdminItemEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() name: string;
  @ApiProperty({ enum: ['draft', 'active', 'unavailable', 'archived', 'hidden'] }) status: string;
  @ApiProperty({ example: '500.00' }) rentalRate: string;
  @ApiProperty({ enum: ['hour', 'day', 'week', 'month'] }) rateUnit: string;
  @ApiProperty() shop: ShopRef;
  @ApiProperty() createdAt: Date;
}

export class AdminReviewEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ minimum: 1, maximum: 5 }) rating: number;
  @ApiProperty({ nullable: true, type: String }) comment: string | null;
  @ApiProperty({ nullable: true, type: Date }) hiddenAt: Date | null;
  @ApiProperty() author: PersonRef;
  @ApiProperty() shop: ShopRef;
  @ApiProperty() createdAt: Date;
}

export class ReportTargetEntity {
  @ApiProperty({ enum: ['item', 'provider', 'user', 'message', 'rental'] }) type: string;
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'Canon EOS 250D', description: 'What was reported, or "(removed)"' }) label: string;
  @ApiProperty({ nullable: true, type: String, description: 'The shop, the message text, the people in a rental…' }) detail: string | null;
}

export class ModerationSubject {
  @ApiProperty({ enum: ['item', 'provider', 'user'], description: 'What an admin can hide or suspend for this report' }) type: string;
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() label: string;
  @ApiProperty() status: string;
}

export class AdminReportEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() reason: string;
  @ApiProperty({ nullable: true, type: String }) details: string | null;
  @ApiProperty({ enum: ['open', 'reviewing', 'resolved', 'dismissed'] }) status: string;
  @ApiProperty() reporter: PersonRef;
  @ApiProperty() target: ReportTargetEntity;
  @ApiProperty({ nullable: true, type: ModerationSubject, description: 'Null for rentals and removed targets' }) subject: ModerationSubject | null;
  @ApiProperty({ description: 'Open reports about the same target, this one included' }) openOnTarget: number;
  @ApiProperty({ nullable: true, type: Date }) resolvedAt: Date | null;
  @ApiProperty() createdAt: Date;
}

export class AdminRentalEntity {
  @ApiProperty({ format: 'uuid', description: 'The rental request id' }) id: string;
  @ApiProperty({ description: "The rental's status, or the request's while there is no rental" }) state: string;
  @ApiProperty() startsAt: Date;
  @ApiProperty() endsAt: Date;
  @ApiProperty() itemName: string;
  @ApiProperty() shop: ShopRef;
  @ApiProperty() renter: PersonRef;
  @ApiProperty() createdAt: Date;
}

class PageMeta {
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}

export class AdminUserPage extends PageMeta {
  @ApiProperty({ type: AdminUserEntity, isArray: true }) results: AdminUserEntity[];
}
export class AdminShopPage extends PageMeta {
  @ApiProperty({ type: AdminShopEntity, isArray: true }) results: AdminShopEntity[];
}
export class AdminItemPage extends PageMeta {
  @ApiProperty({ type: AdminItemEntity, isArray: true }) results: AdminItemEntity[];
}
export class AdminReviewPage extends PageMeta {
  @ApiProperty({ type: AdminReviewEntity, isArray: true }) results: AdminReviewEntity[];
}
export class AdminReportPage extends PageMeta {
  @ApiProperty({ type: AdminReportEntity, isArray: true }) results: AdminReportEntity[];
}
export class AdminRentalPage extends PageMeta {
  @ApiProperty({ type: AdminRentalEntity, isArray: true }) results: AdminRentalEntity[];
}
export class AuditPage extends PageMeta {
  @ApiProperty({ type: AuditEntryEntity, isArray: true }) results: AuditEntryEntity[];
}
