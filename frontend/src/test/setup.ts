import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// Pages are lazy-loaded; under a full parallel run the first load can take over a second.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no modal <dialog> support: open and close it the way a browser would.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

// Each test starts with nothing remembered (the selected location lives in localStorage).
afterEach(() => localStorage.clear());

// Signed-in pages open the live-updates stream with fetch. By default it waits until the page
// closes it; tests of live updates stub their own stream.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))))),
  );
});
afterEach(() => vi.unstubAllGlobals());
