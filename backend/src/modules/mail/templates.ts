import { buildEmail, type Email } from './layout.js';

/** Every email Renta sends, in its words. Codes go in the subject so they show in notifications. */

const greeting = (firstName: string | null) => (firstName ? `Hi ${firstName},` : 'Hi,');

export function passwordResetEmail(input: { to: string; firstName: string | null; code: string; link: string; minutes: number }): Email {
  return buildEmail(input.to, {
    subject: `${input.code} is your Renta password reset code`,
    preview: `Use ${input.code} to choose a new Renta password. It works for ${input.minutes} minutes.`,
    heading: 'Reset your password',
    blocks: [
      { type: 'text', text: greeting(input.firstName) },
      { type: 'text', text: 'We got a request to reset the password for your Renta account. Enter this code on the reset page:' },
      { type: 'code', code: input.code, note: `It works once, for ${input.minutes} minutes.` },
      { type: 'text', text: 'Or use this button to choose a new password:' },
      { type: 'button', label: 'Choose a new password', url: input.link },
      { type: 'note', text: "If you didn't ask, ignore this email. Your password stays the same, and nobody can change it without this code or button." },
    ],
    reason: 'someone asked to reset the password for this Renta account',
  });
}

export function passwordChangedEmail(input: { to: string; firstName: string | null; signInUrl: string }): Email {
  return buildEmail(input.to, {
    subject: 'Your Renta password was changed',
    preview: 'You were signed out on every device. Sign in with your new password.',
    heading: 'Your password was changed',
    blocks: [
      { type: 'text', text: greeting(input.firstName) },
      { type: 'text', text: 'The password for your Renta account was just changed, and you were signed out on every device.' },
      { type: 'button', label: 'Sign in', url: input.signInUrl },
      { type: 'note', text: "If this wasn't you, reset your password right away from the sign-in page." },
    ],
    reason: 'the password for this Renta account was changed',
  });
}

const BROWSERS: [string, RegExp][] = [
  ['Edge', /Edg\//],
  ['Opera', /OPR\//],
  ['Samsung Internet', /SamsungBrowser\//],
  ['Firefox', /Firefox\//],
  ['Chrome', /Chrome\//],
  ['Safari', /Version\/[\d.]+.*Safari\//],
];
const SYSTEMS: [string, RegExp][] = [
  ['an iPhone', /iPhone/],
  ['an iPad', /iPad/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['a Mac', /Macintosh/],
  ['Linux', /Linux/],
];

/** "Chrome on Windows", from a user-agent header; null when it can't tell. Order matters: Edge also says Chrome. */
export function describeBrowser(userAgent: string | undefined): string | null {
  if (!userAgent) return null;
  const browser = BROWSERS.find(([, rule]) => rule.test(userAgent))?.[0];
  const system = SYSTEMS.find(([, rule]) => rule.test(userAgent))?.[0];
  if (browser && system) return `${browser} on ${system}`;
  return browser ?? (system ? `a browser on ${system}` : null);
}

export function signInCodeEmail(input: { to: string; firstName: string | null; code: string; minutes: number; userAgent: string | undefined }): Email {
  const browser = describeBrowser(input.userAgent);
  return buildEmail(input.to, {
    subject: `${input.code} is your Renta sign-in code`,
    preview: `Use ${input.code} to finish signing in to Renta. It works for ${input.minutes} minutes.`,
    heading: 'Confirm it’s you',
    blocks: [
      { type: 'text', text: greeting(input.firstName) },
      { type: 'text', text: `Someone signed in to your Renta account${browser ? ` from ${browser}` : ''}, a browser we haven’t seen before. Enter this code to finish signing in:` },
      { type: 'code', code: input.code, note: `It works once, for ${input.minutes} minutes.` },
      { type: 'note', text: 'After this, Renta remembers that browser for 30 days.' },
      { type: 'note', text: "If this wasn't you, don't share the code with anyone, and change your password: someone knows it." },
    ],
    reason: 'someone signed in to this Renta account from a new browser',
  });
}

/** Confirms a password change from the Account tab (PRD AUTH-05). */
export function passwordChangeCodeEmail(input: { to: string; firstName: string | null; code: string; minutes: number; userAgent: string | undefined }): Email {
  const browser = describeBrowser(input.userAgent);
  return buildEmail(input.to, {
    subject: `${input.code} is your Renta code to change your password`,
    preview: `Use ${input.code} to confirm your new Renta password. It works for ${input.minutes} minutes.`,
    heading: 'Confirm your new password',
    blocks: [
      { type: 'text', text: greeting(input.firstName) },
      { type: 'text', text: `Someone asked to change the password of your Renta account${browser ? ` from ${browser}` : ''}. Enter this code to confirm it:` },
      { type: 'code', code: input.code, note: `It works once, for ${input.minutes} minutes.` },
      { type: 'note', text: 'Your password stays the same until the code is entered.' },
      { type: 'note', text: "Didn't ask for this? Don't share the code with anyone. Someone knows your password: reset it now with “Forgot password?” on the sign-in page." },
    ],
    reason: 'someone asked to change the password of this Renta account',
  });
}

const EVENT = {
  requests: { button: 'View request', reason: 'you get emails about rental requests' },
  agreements: { button: 'View agreement', reason: 'you get emails about rental agreements' },
  reminders: { button: 'View rental', reason: 'you get return reminders by email' },
  messages: { button: 'Reply', reason: 'you get emails about unread messages' },
} as const;

/** An in-app notification sent by email too: its title is the subject and heading (PRD NOTIF-07). */
export function eventEmail(input: {
  to: string;
  firstName: string | null;
  group: keyof typeof EVENT;
  title: string;
  body: string | null;
  url: string;
  settingsUrl: string;
}): Email {
  const event = EVENT[input.group];
  return buildEmail(input.to, {
    subject: input.title,
    preview: input.body ?? `Open Renta to see the details.`,
    heading: input.title,
    blocks: [
      { type: 'text', text: greeting(input.firstName) },
      ...(input.body ? [{ type: 'text' as const, text: input.body }] : []),
      { type: 'button', label: event.button, url: input.url },
      { type: 'note', text: `Don't want these emails? Turn them off under Email notifications in your profile: ${input.settingsUrl}` },
    ],
    reason: event.reason,
  });
}
