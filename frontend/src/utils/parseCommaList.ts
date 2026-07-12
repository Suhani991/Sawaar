/**
 * Parses a comma-separated form field (e.g. "Pattern Making, Draping") into a
 * trimmed, non-empty string array — shared by every edit/create form that
 * uses a plain-text field for a tag/skill list instead of a dedicated
 * tag-input component.
 */
export function parseCommaList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}
