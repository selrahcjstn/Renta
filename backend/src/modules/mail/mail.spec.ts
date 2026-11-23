import { resetLink } from '../auth/password-reset.service.js';
import { toHtml } from './mail.service.js';

describe('mail', () => {
  it('builds escaped HTML paragraphs and a button from the plain text', () => {
    const html = toHtml({ to: 'a@b.c', subject: 'S', text: 'Hi <Ana>,\n\nLine one\nline two', action: { label: 'Go & see', url: 'http://x.test/?a=1&b="2"' } });
    expect(html).toContain('<p style="margin:0 0 16px">Hi &lt;Ana&gt;,</p>');
    expect(html).toContain('Line one<br>line two');
    expect(html).toContain('href="http://x.test/?a=1&amp;b=&quot;2&quot;"');
    expect(html).toContain('>Go &amp; see</a>');
    expect(html).not.toContain('<Ana>');
  });

  it('puts the reset token in the link fragment, which browsers never send to servers', () => {
    expect(resetLink('abc_-123')).toMatch(/^http:\/\/localhost:\d+\/reset-password#token=abc_-123$/);
  });
});
