export interface Version { number: string; name: string; notes: string }
export function newest(text: string): Version;
export function current(): Version;
export function later(a: string, b: string): boolean;
