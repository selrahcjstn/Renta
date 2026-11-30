import { resetLink } from '../auth/password-reset.service.js';
import { buildEmail } from './layout.js';
import { passwordChangedEmail, passwordResetEmail } from './templates.js';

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

  it('puts the reset token in the link fragment, which browsers never send to servers', () => {
    expect(resetLink('abc_-123')).toMatch(/^http:\/\/localhost:\d+\/reset-password#token=abc_-123$/);
  });
});
