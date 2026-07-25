import type { ReactNode } from 'react';
import { cn } from '@design-system/utilities';

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

interface TableProps<T> {
  columns: Array<TableColumn<T>>;
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  className?: string;
}

/** A generic, typed data table — the reusable version of the ad-hoc tables built inline across the admin pages (Sprint 16). */
export function Table<T>({ columns, rows, rowKey, emptyMessage = 'No results.', className }: TableProps<T>) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-stone">{emptyMessage}</p>;
  }

  return (
    <div className={cn('surface overflow-x-auto rounded-2xl', className)}>
      <table className="w-full min-w-max text-left text-sm">
        <thead>
          <tr className="border-b border-beige">
            {columns.map((column) => (
              <th key={column.key} className={cn('text-eyebrow px-4 py-3 text-left', column.className)}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-beige">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="transition-colors duration-150 hover:bg-sand/50">
              {columns.map((column) => (
                <td key={column.key} className={cn('px-4 py-3 text-charcoal', column.className)}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
