// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/extend-expect';
import { webcrypto } from 'crypto';

// jsdom has no WebCrypto: borrow Node's (getRandomValues + subtle.digest for PKCE).
if (!window.crypto || !window.crypto.subtle) {
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
}

window.matchMedia = () => ({
  addListener: () => {},
  removeListener: () => {},
});

beforeEach(() => {
  const localStorageMock = function localStorageMock() {
    let store = {};
    return {
      getItem(key) {
        return store[key];
      },
      setItem(key, value) {
        store[key] = value.toString();
      },
      clear() {
        store = {};
      },
      removeItem(key) {
        delete store[key];
      },
    };
  };

  Object.defineProperty(window, 'localStorage', { value: localStorageMock() });
});
