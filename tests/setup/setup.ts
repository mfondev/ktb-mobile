import { sampleDelay } from '@/mock/server';

sampleDelay.ms = 0;
beforeEach(() => {
  // Nothing in a test may reach a server.
  globalThis.fetch = jest.fn(() => Promise.reject(new Error('A test tried to use the network.')));
});
