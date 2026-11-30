import { resetLink } from '../auth/password-reset.service.js';
import { buildEmail } from './layout.js';
import { describeBrowser, eventEmail, passwordChangedEmail, passwordResetEmail, signInCodeEmail } from './templates.js';

describe('mail', () => {
  it('escapes everything it puts in the HTML', () => {
    const email = buildEmail('a@b.c', {
      subject: 'S <1>',
      preview: 'P',
      heading: 'Hi <Ana>',
      blocks: [
        { type: 'text', text: `Tom & "Jerry" <script>` },
        { type: 'button', label: 'Go & see', url: 'http://x.test/?a=1&b="2"' },
      ],
      reason: 'R',
    });
    expect(email.html).toContain('Hi &lt;Ana&gt;');
    expect(email.html).toContain('Tom &amp; &quot;Jerry&quot; &lt;script&gt;');
    expect(email.html).toContain('href="http://x.test/?a=1&amp;b=&quot;2&quot;"');
    expect(email.html).toContain('>Go &amp; see</a>');
    expect(email.html).not.toMatch(/<script>|<Ana>/);
  });

  it('builds the plain-text part from the same blocks, with the footer', () => {
    const email = passwordResetEmail({ to: 'ana@example.com', firstName: 'Ana', code: '048213', link: 'http://x.test/reset#token=t', minutes: 30 });
    expect(email.subject).toBe('048213 is your Renta password reset code');
    expect(email.text).toContain('Hi Ana,');
    expect(email.text).toContain('048213\nIt works once, for 30 minutes.');
    expect(email.text).toContain('Choose a new password: http://x.test/reset#token=t');
    expect(email.text).toContain('This email was sent to ana@example.com because someone asked to reset the password for this Renta account.');
    // The code is in the card, spaced out, and in the hidden inbox preview.
    expect(email.html).toMatch(/letter-spacing:8px[^>]*>048213</);
    expect(email.html).toContain('Use 048213 to choose a new Renta password.');
  });

  it('greets without a name when the account has no profile', () => {
    expect(passwordChangedEmail({ to: 'a@b.c', firstName: null, signInUrl: 'http://x.test/signin' }).text).toContain('\n\nHi,\n\n');
  });

  it('names the browser and system a sign-in came from', () => {
    expect(describeBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0')).toBe('Edge on Windows');
    expect(describeBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')).toBe('Safari on an iPhone');
    expect(describeBrowser('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toBe('Chrome on Android');
    expect(describeBrowser('curl/8.0')).toBeNull();
    expect(describeBrowser(undefined)).toBeNull();
  });

  it('writes the sign-in code email, with or without a known browser', () => {
    const email = signInCodeEmail({ to: 'a@b.c', firstName: 'Ana', code: '000123', minutes: 10, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Gecko/20100101 Firefox/133.0' });
    expect(email.subject).toBe('000123 is your Renta sign-in code');
    expect(email.text).toContain('from Firefox on a Mac, a browser we haven’t seen before');
    expect(email.text).toContain('000123\nIt works once, for 10 minutes.');
    expect(signInCodeEmail({ to: 'a@b.c', firstName: null, code: '1', minutes: 10, userAgent: undefined }).text).toContain('Someone signed in to your Renta account, a browser');
  });

  it('turns a notification into an email, with a way to turn these off', () => {
    const email = eventEmail({ to: 'a@b.c', firstName: 'Ana', group: 'messages', title: 'New message from Ben', body: null, url: 'http://x.test/app/messages/1', settingsUrl: 'http://x.test/app/profile' });
    expect(email.subject).toBe('New message from Ben');
    expect(email.text).toContain('Reply: http://x.test/app/messages/1');
    expect(email.text).toContain('Turn them off under Email notifications in your profile: http://x.test/app/profile');
    expect(email.text).toContain('because you get emails about unread messages.');
  });

  it('puts the reset token in the link fragment, which browsers never send to servers', () => {
    expect(resetLink('abc_-123')).toMatch(/^http:\/\/localhost:\d+\/reset-password#token=abc_-123$/);
  });
});
