// @app
import generateRandomString from 'utils/generateRandomString';

// RFC 7636: the verifier must be 43-128 characters long.
const CODE_VERIFIER_LENGTH = 64;

function base64UrlEncode(bytes) {
  return window.btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function generateCodeVerifier() {
  return generateRandomString(CODE_VERIFIER_LENGTH);
}

export async function generateCodeChallenge(codeVerifier) {
  // The verifier is ASCII only, so each char code is already its UTF-8 byte.
  const data = Uint8Array.from(codeVerifier, (char) => char.charCodeAt(0));
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}
