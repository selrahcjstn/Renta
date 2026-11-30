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
