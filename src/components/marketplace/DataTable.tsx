import React from 'react';
import { EmptyState } from '../common/EmptyState';

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  emptyTitle = 'No Records Found',
  emptyDescription = 'There are currently no items matching this view.',
}: DataTableProps<T>) {
  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="bg-obsidian-900 border border-ivory-100/10 rounded-sm overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-ivory-100/10 bg-obsidian-950/70">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`py-3.5 px-4 text-[10px] uppercase tracking-[0.18em] text-ivory-300/75 font-semibold whitespace-nowrap ${
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left'
                }`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ivory-100/5 text-sm">
          {data.map((row) => (
            <tr key={rowKey(row)} className="hover:bg-obsidian-950/40 transition-colors">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`py-3.5 px-4 text-ivory-200 tabular-nums ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left'
                  }`}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
