import { ApiProperty } from '@nestjs/swagger';

export interface UserRow {
  id: string;
  email: string;
  passwordHash: string | null;
  googleSub: string | null;
  role: string;
  status: string;
  createdAt: Date;
}

export interface ProfileRow {
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  emailRequests: boolean;
  emailAgreements: boolean;
  emailReminders: boolean;
  emailMessages: boolean;
}

/** Which event emails the person gets (PRD NOTIF-07). */
export class EmailNotificationsEntity {
  @ApiProperty({ description: 'New, accepted, rejected and cancelled requests' }) requests: boolean;
  @ApiProperty({ description: 'Agreement confirmed' }) agreements: boolean;
  @ApiProperty({ description: 'Return due soon and overdue' }) reminders: boolean;
  @ApiProperty({ description: 'Messages still unread after 15 minutes' }) messages: boolean;
}

/** The user as the API returns it. Never includes the password hash or the Google id. */
export class UserEntity {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() email: string;
  @ApiProperty() fullName: string;
  @ApiProperty({ nullable: true, type: String }) phone: string | null;
  @ApiProperty({ nullable: true, type: String, description: 'A full URL (Google) or a /uploads/… path on this API' })
  avatarUrl: string | null;
  @ApiProperty({ enum: ['renter', 'owner', 'admin'] }) role: string;
  @ApiProperty({ description: 'False for accounts that only sign in with Google' })
  hasPassword: boolean;
  @ApiProperty() googleLinked: boolean;
  @ApiProperty({ type: EmailNotificationsEntity }) emailNotifications: EmailNotificationsEntity;
  @ApiProperty() createdAt: Date;

  static from(user: UserRow, profile: ProfileRow | null): UserEntity {
    const entity = new UserEntity();
    entity.id = user.id;
    entity.email = user.email;
    entity.fullName = profile?.fullName ?? user.email.split('@')[0]!;
    entity.phone = profile?.phone ?? null;
    entity.avatarUrl = profile?.avatarUrl ?? null;
    entity.role = user.role;
    entity.hasPassword = user.passwordHash !== null;
    entity.googleLinked = user.googleSub !== null;
    entity.emailNotifications = {
      requests: profile?.emailRequests ?? true,
      agreements: profile?.emailAgreements ?? true,
      reminders: profile?.emailReminders ?? true,
      messages: profile?.emailMessages ?? true,
    };
    entity.createdAt = user.createdAt;
    return entity;
  }
}
