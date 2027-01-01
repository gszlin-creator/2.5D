declare module 'virtual:skins' {
  /** The Merchant's skins by name, packed (bake.ts). Empty while developing. */
  const baked: Record<string, string>; export default baked;
  /** Where everybody else's lie, by name (larder.ts). */
  export const files: Record<string, string>;
}
