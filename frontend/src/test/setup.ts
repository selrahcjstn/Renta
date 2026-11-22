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
