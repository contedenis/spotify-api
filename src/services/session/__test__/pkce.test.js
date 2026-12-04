// @own
import { generateCodeChallenge, generateCodeVerifier } from '../pkce';

describe('pkce', () => {
  it('generates a 64-char URL-safe verifier, different each time', () => {
    const first = generateCodeVerifier();
    const second = generateCodeVerifier();

    expect(first).toMatch(/^[A-Za-z0-9_-]{64}$/);
    expect(first).not.toBe(second);
  });

  it('derives the S256 challenge from RFC 7636 appendix B', async () => {
    await expect(
      generateCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
    ).resolves.toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});
