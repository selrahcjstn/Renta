import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { env } from '../../config/env.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Email } from '../mail/layout.js';
import { MailService } from '../mail/mail.service.js';
import { eventEmail } from '../mail/templates.js';
import { EMAIL_GROUPS, type EmailGroup, type NotificationType } from './notifications.service.js';

/** Emails sent per run; the rest wait for the next minute. */
const BATCH = 50;
/** A message is emailed only if it's still unread this long after it arrived. */
export const MESSAGE_DELAY_MS = 15 * 60_000;
/** At most one message email per conversation in this time. */
const MESSAGE_GAP_MS = 60 * 60_000;
/** Tries before an email is marked failed. */
export const MAX_ATTEMPTS = 3;

const SETTING = { requests: 'emailRequests', agreements: 'emailAgreements', reminders: 'emailReminders', messages: 'emailMessages' } as const;

type Row = { id: string; userId: string; type: string; title: string; body: string | null; link: string | null; readAt: Date | null; emailAttempts: number; createdAt: Date };

/**
 * Event emails (PRD NOTIF-07). The notification row is the queue: notify() marks emailed types
 * pending in the same transaction as the change, so nothing is emailed for a change that was
 * rolled back, and nothing is lost if the server stops. Every minute this job sends them, or marks
 * them skipped when the person turned that kind off, already read it, or can't sign in.
 */
@Injectable()
export class NotificationEmailService {
  private readonly logger = new Logger(NotificationEmailService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // Tests run the job themselves, so a test app's timer never takes rows another test is checking.
  @Cron(CronExpression.EVERY_MINUTE)
  async tick(): Promise<void> {
    if (env.nodeEnv !== 'test') await this.sendPending();
  }

  /** Sends or skips due emails, oldest first, up to 50. Returns how many were sent. */
  async sendPending(now = new Date()): Promise<number> {
    const db = this.prisma.db.orm.public;
    const rows = await db.Notification.where({ emailStatus: 'pending' })
      .where((n) => n.createdAt.lt(now))
      .orderBy((n) => n.createdAt.asc())
      .limit(BATCH)
      .all();
    let sent = 0;
    for (const row of rows) {
      const email = await this.compose(row, now);
      if (email === 'wait') continue;
      if (email === 'skip') {
        await db.Notification.where({ id: row.id, emailStatus: 'pending' }).update({ emailStatus: 'skipped' });
        continue;
      }
      // Claim the row first, so two runs at once never send the same email twice.
      const attempts = row.emailAttempts + 1;
      const claimed = await db.Notification.where({ id: row.id, emailStatus: 'pending', emailAttempts: row.emailAttempts }).updateAndCount({ emailAttempts: attempts });
      if (claimed === 0) continue;
      try {
        await this.mail.send(email);
        await db.Notification.where({ id: row.id }).update({ emailStatus: 'sent', emailedAt: new Date() });
        sent++;
      } catch (error) {
        const failed = attempts >= MAX_ATTEMPTS;
        await db.Notification.where({ id: row.id }).update({ emailStatus: failed ? 'failed' : 'pending' });
        this.logger.error(`Could not email notification ${row.id} (try ${attempts} of ${MAX_ATTEMPTS}): ${String(error)}`);
      }
    }
    return sent;
  }

  /** The email to send, 'skip' when it shouldn't go out, or 'wait' for a message that may still be read. */
  private async compose(row: Row, now: Date): Promise<Email | 'skip' | 'wait'> {
    const db = this.prisma.db.orm.public;
    const group: EmailGroup | undefined = EMAIL_GROUPS[row.type as NotificationType];
    if (!group) return 'skip';
    if (group === 'messages') {
      if (now.getTime() - row.createdAt.getTime() < MESSAGE_DELAY_MS) return 'wait';
      if (row.readAt || (await this.readConversation(row))) return 'skip';
      const recent = await db.Notification.where({ userId: row.userId, type: row.type, link: row.link, emailStatus: 'sent' })
        .where((n) => n.emailedAt.gt(new Date(now.getTime() - MESSAGE_GAP_MS)))
        .first();
      if (recent) return 'skip';
    }
    const user = await db.User.where({ id: row.userId }).first();
    const profile = await db.UserProfile.where({ userId: row.userId }).first();
    if (!user || user.status !== 'active' || !profile || !profile[SETTING[group]]) return 'skip';
    return eventEmail({
      to: user.email,
      firstName: profile.fullName.split(' ')[0] ?? null,
      group,
      title: row.title,
      body: row.body,
      url: `${env.frontendOrigin}${row.link ?? '/app/notifications'}`,
      settingsUrl: `${env.frontendOrigin}/app/profile`,
    });
  }

  /** Whether the person opened the conversation after this message notification was made. */
  private async readConversation(row: Row): Promise<boolean> {
    const conversationId = /^\/app\/messages\/([0-9a-f-]{36})$/.exec(row.link ?? '')?.[1];
    if (!conversationId) return false;
    const participant = await this.prisma.db.orm.public.ConversationParticipant.where({ conversationId, userId: row.userId }).first();
    return !!participant?.lastReadAt && participant.lastReadAt.getTime() >= row.createdAt.getTime();
  }
}
