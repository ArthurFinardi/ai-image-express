import type { JSX } from "preact";

export interface ColumnDef<T> {
  id?: string; // identificador da coluna (para sort)
  header: string;
  key?: string; // propriedade no objeto
  accessor?: (row: T, index: number) => unknown;
  renderCell?: (row: T, index: number) => JSX.Element;
  align?: "left" | "center" | "right";
  width?: number | string;
  sortable?: boolean;
}

export interface DataTableProps<T> {
  rows: T[];
  rowKey: (row: T) => string;
  columns: ColumnDef<T>[];
  selectedId?: string;
  onRowClick?: (row: T) => void;
  emptyState?: JSX.Element;
  class?: string;
  loading?: boolean;
  sortKey?: string;
  sortOrder?: "asc" | "desc";
  onSortChange?: (col: ColumnDef<T>) => void;
}

export default function DataTable<T>({
  rows,
  rowKey,
  columns,
  selectedId,
  onRowClick,
  emptyState,
  class: className = "",
  loading = false,
  sortKey,
  sortOrder,
  onSortChange,
}: DataTableProps<T>) {
  const hasRows = rows.length > 0;
  return (
    <div
      class={`rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm overflow-hidden ${className}`}
    >
      {loading && (
        <div class="flex min-h-[240px] items-center justify-center">
          <span
            class="fa-solid fa-spinner fa-spin text-2xl text-base-content/60"
            aria-hidden="true"
          />
        </div>
      )}
      {!loading && (
        <table class="table">
          <thead>
            <tr>
              {columns.map((c) => {
                const isSorted = !!(c.id && c.id === sortKey);
                const canSort = !!c.sortable && !!onSortChange;
                return (
                  <th
                    style={{
                      textAlign: c.align ?? "left",
                      width: c.width as never,
                    }}
                  >
                    {canSort
                      ? (
                        <button
                          type="button"
                          class="flex items-center gap-1 hover:underline"
                          onClick={() => onSortChange?.(c)}
                        >
                          <span>{c.header}</span>
                          {isSorted && (
                            <span
                              class={`fa-solid ${
                                sortOrder === "desc"
                                  ? "fa-sort-down"
                                  : "fa-sort-up"
                              } text-xs`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      )
                      : <span>{c.header}</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {!hasRows && (
              <tr>
                <td colSpan={columns.length}>
                  {emptyState ?? (
                    <div class="p-6 text-center text-sm text-base-content/60">
                      Nenhum dado encontrado
                    </div>
                  )}
                </td>
              </tr>
            )}
            {hasRows && rows.map((row, idx) => {
              const id = rowKey(row);
              return (
                <tr
                  class={selectedId === id ? "bg-base-200/50" : ""}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((c) => (
                    <td style={{ textAlign: c.align ?? "left" }}>
                      {c.renderCell
                        ? c.renderCell(row, idx)
                        : renderValue(getValue(row, c, idx))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

function getValue<T>(row: T, c: ColumnDef<T>, index: number): unknown {
  if (c.accessor) return c.accessor(row, index);
  if (c.key && typeof row === "object" && row != null) {
    const o = row as Record<string, unknown>;
    return o[c.key];
  }
  return undefined;
}

function renderValue(v: unknown): JSX.Element {
  if (v == null) return <span class="text-base-content/60">—</span>;
  if (typeof v === "boolean") return <span>{v ? "Sim" : "Não"}</span>;
  return <span>{String(v)}</span>;
}
