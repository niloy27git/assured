/** Convert a snake_case key to camelCase */
export function snakeToCamel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Convert camelCase key to snake_case */
export function camelToSnake(s: string): string {
  return s.replace(/([A-Z])/g, (c: string) => `_${c.toLowerCase()}`);
}

/** Map all keys of a record from snake_case to camelCase */
export function toCamel(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[snakeToCamel(k)] = v;
  }
  return out;
}

/** Map an array of records from snake_case to camelCase */
export function mapToCamel(arr: Record<string, unknown>[]): Record<string, unknown>[] {
  return arr.map(toCamel);
}
