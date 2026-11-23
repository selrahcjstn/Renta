import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { env } from '../../config/env.js';

export interface Email {
  to: string;
  subject: string;
  /** Plain text, always sent; the HTML part is built from it. */
  text: string;
  /** An optional button under the text. */
  action?: { label: string; url: string };
}

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A plain, readable HTML version of the email. */
export function toHtml(email: Email): string {
  const paragraphs = email.text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px">${escape(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const button = email.action
    ? `<p style="margin:24px 0"><a href="${escape(email.action.url)}" style="background:#d93440;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${escape(email.action.label)}</a></p>`
    : '';
  return `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#27242b;max-width:520px">${paragraphs}${button}</div>`;
}

/**
 * Sends email over SMTP (SMTP_URL). Without SMTP_URL, which the config allows only outside
 * production, emails are written to the log instead so links can be followed in development.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null = env.smtpUrl ? createTransport(env.smtpUrl) : null;

  async send(email: Email): Promise<void> {
    const text = email.action ? `${email.text}\n\n${email.action.label}: ${email.action.url}` : email.text;
    if (!this.transport) {
      if (env.nodeEnv !== 'test') this.logger.log(`Email not sent (no SMTP_URL). To: ${email.to} | ${email.subject}\n${text}`);
      return;
    }
    await this.transport.sendMail({ from: env.mailFrom, to: email.to, subject: email.subject, text, html: toHtml(email) });
  }
}
