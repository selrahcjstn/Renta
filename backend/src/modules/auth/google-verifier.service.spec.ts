import { UnauthorizedException } from '@nestjs/common';
import { GoogleVerifier } from './google-verifier.service.js';

const verifierReturning = (payload: Record<string, unknown> | Error) => {
  const verifier = new GoogleVerifier();
  const client = (verifier as unknown as { client: { verifyIdToken: unknown } }).client;
  client.verifyIdToken = vi.fn(async () => {
    if (payload instanceof Error) throw payload;
    return { getPayload: () => payload };
  });
  return { verifier, client: client as { verifyIdToken: ReturnType<typeof vi.fn> } };
};

describe('GoogleVerifier', () => {
  it('returns the identity for a valid token issued to our client', async () => {
    const { verifier, client } = verifierReturning({
      sub: '1234',
      email: 'ana@gmail.com',
      email_verified: true,
      name: 'Ana Reyes',
      picture: 'https://lh3.googleusercontent.com/a/x',
    });
    await expect(verifier.verify('token', 'client-id')).resolves.toEqual({
      sub: '1234',
      email: 'ana@gmail.com',
      name: 'Ana Reyes',
      picture: 'https://lh3.googleusercontent.com/a/x',
    });
    expect(client.verifyIdToken).toHaveBeenCalledWith({ idToken: 'token', audience: 'client-id' });
  });

  it('rejects a token Google does not accept (bad signature, wrong audience, expired)', async () => {
    const { verifier } = verifierReturning(new Error('Wrong recipient'));
    await expect(verifier.verify('token', 'client-id')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an account whose email Google has not verified', async () => {
    const { verifier } = verifierReturning({ sub: '1', email: 'x@example.com', email_verified: false });
    await expect(verifier.verify('token', 'client-id')).rejects.toThrow('not verified');
  });
});
