// nodemailer ships no types; this declares only the part the mail service uses.
declare module 'nodemailer' {
  export interface MailMessage {
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
  }

  export interface Transporter {
    sendMail(message: MailMessage): Promise<unknown>;
  }

  export function createTransport(url: string): Transporter;
}
