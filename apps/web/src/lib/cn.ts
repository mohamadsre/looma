/**
 * Minimal class-name joiner (avoids an extra dependency in Phase B).
 * Falsy values are dropped, strings are joined with a single space.
 */
export function cn(
  ...inputs: Array<string | false | null | undefined>
): string {
  return inputs.filter(Boolean).join(' ');
}
