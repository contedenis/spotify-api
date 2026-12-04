// 64 URL-safe characters: 256 is a multiple of 64, so mapping random bytes
// with `% 64` keeps every character equally likely.
const POSSIBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function generateRandomString(length) {
  const bytes = window.crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => POSSIBLE[byte % POSSIBLE.length]).join('');
}

export default generateRandomString;
