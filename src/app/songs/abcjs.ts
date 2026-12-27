import * as abcjsModule from 'abcjs';

type Abcjs = typeof abcjsModule;

// Bundlers expose the CommonJS module of abcjs either directly or as the default export.
export const abcjs: Abcjs = (abcjsModule as unknown as { default?: Abcjs }).default ?? abcjsModule;
