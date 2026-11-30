/**
 * The one look every Renta email shares: the wordmark, a white card with a heading and blocks, and
 * a small footer saying who it was sent to and why. Built with tables and inline styles, which is
 * what Gmail, Outlook and phone mail apps reliably display. Every email also has a plain-text part.
 */

export type Block =
  | { type: 'text'; text: string }
  /** A one-time code, large and spaced out, with a line under it such as when it expires. */
  | { type: 'code'; code: string; note: string }
  | { type: 'button'; label: string; url: string }
  /** Smaller grey text, for "If you didn't ask…" lines. */
  | { type: 'note'; text: string };

export interface EmailContent {
  subject: string;
  /** The line inbox lists show next to the subject. */
  preview: string;
  heading: string;
  blocks: Block[];
  /** Ends "This email was sent to <to> because …". */
  reason: string;
}

export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const COLORS = { brand: '#e9434b', button: '#c92f3a', ink: '#27242b', soft: '#716c78', muted: '#9a95a1', page: '#f4f2f7', line: '#eeeaf2' };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function blockHtml(block: Block): string {
  switch (block.type) {
    case 'text':
      return `<p style="margin:0 0 16px;font:400 16px/1.5 ${FONT};color:${COLORS.ink}">${escape(block.text)}</p>`;
    case 'code':
      return (
        `<div style="margin:8px 0 8px;padding:18px 12px;background:${COLORS.page};border-radius:12px;text-align:center;font:700 32px/1.2 ${FONT};letter-spacing:8px;color:${COLORS.ink}">${escape(block.code)}</div>` +
        `<p style="margin:0 0 24px;text-align:center;font:400 13px/1.5 ${FONT};color:${COLORS.soft}">${escape(block.note)}</p>`
      );
    case 'button':
      return (
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="border-radius:999px;background:${COLORS.button}">` +
        `<a href="${escape(block.url)}" style="display:inline-block;padding:12px 24px;font:600 16px/1.2 ${FONT};color:#ffffff;text-decoration:none;border-radius:999px">${escape(block.label)}</a>` +
        `</td></tr></table>`
      );
    case 'note':
      return `<p style="margin:0 0 12px;font:400 14px/1.5 ${FONT};color:${COLORS.soft}">${escape(block.text)}</p>`;
  }
}

function blockText(block: Block): string {
  switch (block.type) {
    case 'text':
    case 'note':
      return block.text;
    case 'code':
      return `${block.code}\n${block.note}`;
    case 'button':
      return `${block.label}: ${block.url}`;
  }
}

export function buildEmail(to: string, content: EmailContent): Email {
  const footer = `This email was sent to ${to} because ${content.reason}.`;
  const text = ['Renta', content.heading, ...content.blocks.map(blockText), '—', footer].join('\n\n');
  const html =
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light"><title>${escape(content.subject)}</title></head>` +
    `<body style="margin:0;padding:0;background:${COLORS.page}">` +
    // Shown in inbox lists, hidden in the email itself.
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(content.preview)}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page}"><tr><td align="center" style="padding:32px 16px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">` +
    `<tr><td style="padding:0 4px 20px;font:800 26px/1 ${FONT};letter-spacing:-0.5px;color:${COLORS.brand}">Renta</td></tr>` +
    `<tr><td style="background:#ffffff;border:1px solid ${COLORS.line};border-radius:16px;padding:32px 28px">` +
    `<h1 style="margin:0 0 20px;font:700 22px/1.3 ${FONT};color:${COLORS.ink}">${escape(content.heading)}</h1>` +
    content.blocks.map(blockHtml).join('') +
    `</td></tr>` +
    `<tr><td style="padding:20px 4px 0;font:400 12px/1.6 ${FONT};color:${COLORS.muted}">${escape(footer)}<br>Renta · Rent what you need from people nearby.</td></tr>` +
    `</table></td></tr></table></body></html>`;
  return { to, subject: content.subject, text, html };
}
