import fc from 'fast-check';

const seed = Number(process.env.FC_SEED ?? (process.env.CI ? 594022 : Date.now() | 0));
if (!Number.isInteger(seed)) throw new Error('FC_SEED must be an integer');
fc.configureGlobal({ seed, ...(process.env.FC_PATH ? { path: process.env.FC_PATH } : {}) });
console.info('fast-check seed', seed);
