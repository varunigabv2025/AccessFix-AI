import nodeTest from 'node:test';
export const test: typeof nodeTest = (globalThis as any).test ?? nodeTest;
