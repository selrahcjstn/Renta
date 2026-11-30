import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { env } from '../../config/env.js';
import type { Email } from './layout.js';

/**
 * Sends email over SMTP (SMTP_URL). Without SMTP_URL, which the config allows only outside
 * production, emails are written to the log instead so codes and links can be used in development.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null = env.smtpUrl ? createTransport(env.smtpUrl) : null;

  async send(email: Email): Promise<void> {
    if (!this.transport) {
      if (env.nodeEnv !== 'test') this.logger.log(`Email not sent (no SMTP_URL). To: ${email.to} | ${email.subject}\n${email.text}`);
      return;
    }
    await this.transport.sendMail({ from: env.mailFrom, to: email.to, subject: email.subject, text: email.text, html: email.html });
  }
}
