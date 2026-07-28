/** Short "Jan 1"-style date label used by trend/activity chart axes. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
