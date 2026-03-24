/**
 * Typed query helpers to work around @supabase/ssr@0.9.0 + Next.js 16
 * generic inference issue where query results are typed as 'never'.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function castResult<T>(result: { data: any; error: any }): { data: T | null; error: unknown } {
  return result as { data: T | null; error: unknown }
}
