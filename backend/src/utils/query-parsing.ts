/**
 * Parses a comma-separated query-string value (e.g. `?skills=a,b,c`) into a
 * trimmed, non-empty string array — shared by profile.dto.ts and
 * portfolio.dto.ts instead of each defining its own copy.
 */
export function commaSeparatedList(value: string | undefined): string[] | undefined {
  if (!value) {
    return undefined;
  }
  const items = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}
