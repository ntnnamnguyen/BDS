export {};

declare global {
  interface ImportMeta {
    readonly env: {
      readonly SSR: boolean;
    };
  }
}
