"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Search,
  X,
} from "lucide-react";
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { toCsv, downloadCsv } from "./csv";

/** Features every admin table gets. Kept at module scope so they stay stable. */
export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString, equalsString: filterFn_equalsString },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, datetime: sortFn_datetime },
});

export type DataTableFeatures = typeof dataTableFeatures;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DataTableColumn<TData extends RowData> = ColumnDef<DataTableFeatures, TData, any>;

export type DataTableFilter = {
  /** Column id the filter applies to (exact match on the column's value). */
  columnId: string;
  label: string;
  options: { label: string; value: string }[];
};

type DataTableProps<TData extends RowData> = {
  data: TData[];
  columns: DataTableColumn<TData>[];
  filters?: DataTableFilter[];
  searchPlaceholder?: string;
  /** File name (without extension) for "Export CSV". Omit to hide the button. */
  exportFileName?: string;
  pageSize?: number;
  isLoading?: boolean;
  emptyMessage?: string;
  /** Replaces `emptyMessage` with richer content (e.g. a "Clear filters" button). */
  emptyState?: React.ReactNode;
  getRowId?: (row: TData) => string;
  /** Columns kept for search and CSV export but not shown. */
  hiddenColumns?: string[];
  /** Makes rows clickable (and focusable, opening on Enter). */
  onRowClick?: (row: TData) => void;
  /** Extra controls in the toolbar, before "Export CSV". */
  toolbar?: React.ReactNode;
};

export function DataTable<TData extends RowData>({
  data,
  columns,
  filters = [],
  searchPlaceholder = "Search",
  exportFileName,
  pageSize = 10,
  isLoading,
  emptyMessage = "Nothing matches these filters.",
  emptyState,
  getRowId,
  hiddenColumns,
  onRowClick,
  toolbar,
}: DataTableProps<TData>) {
  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
    globalFilterFn: "includesString",
    initialState: {
      pagination: { pageIndex: 0, pageSize },
      columnVisibility: Object.fromEntries((hiddenColumns ?? []).map((id) => [id, false])),
    },
  });

  const { globalFilter, columnFilters, pagination } = table.state;
  const filteredCount = table.getPrePaginatedRowModel().rows.length;
  const hasFilters = Boolean(globalFilter) || columnFilters.length > 0;
  const first = filteredCount === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const last = Math.min(filteredCount, (pagination.pageIndex + 1) * pagination.pageSize);

  function exportCsv() {
    // Display-only columns (buttons) have no value to export.
    const leafColumns = table.getAllLeafColumns().filter((c) => c.accessorFn);
    const header = leafColumns.map((c) =>
      typeof c.columnDef.header === "string" ? c.columnDef.header : c.id,
    );
    const rows = table
      .getPrePaginatedRowModel()
      .rows.map((row) => leafColumns.map((c) => row.getValue(c.id)));
    downloadCsv(`${exportFileName}.csv`, toCsv([header, ...rows]));
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar: search, filters, export */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-w-[240px] flex-1 items-center">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 size-4 text-pw-brand-stone" aria-hidden />
          <input
            type="search"
            value={(globalFilter as string | undefined) ?? ""}
            onChange={(e) => table.setGlobalFilter(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-pw-sm border border-pw-border-subtle bg-admin-field pr-3 pl-9 text-[14px] placeholder:text-pw-brand-stone focus:border-pw-border-focus focus:outline-none"
          />
        </label>
        {filters.map((filter) => {
          const column = table.getColumn(filter.columnId);
          if (!column) return null;
          return (
            <select
              key={filter.columnId}
              aria-label={filter.label}
              value={(column.getFilterValue() as string | undefined) ?? ""}
              onChange={(e) => column.setFilterValue(e.target.value || undefined)}
              className="h-10 rounded-pw-sm border border-pw-border-subtle bg-pw-bg-surface px-3 text-[14px] focus:border-pw-border-focus focus:outline-none"
            >
              <option value="">All {filter.label.toLowerCase()}</option>
              {filter.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          );
        })}
        {hasFilters && (
          <Button
            variant="ghost"
            size="md"
            onClick={() => {
              table.setGlobalFilter("");
              table.resetColumnFilters();
            }}
          >
            <X className="size-4" aria-hidden /> Clear
          </Button>
        )}
        {toolbar}
        {exportFileName && (
          <Button variant="secondary" onClick={exportCsv} disabled={filteredCount === 0} className="ml-auto">
            <Download className="size-4" aria-hidden /> Export CSV
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-pw-lg border border-pw-border-subtle bg-pw-bg-surface shadow-pw-1">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead className="bg-pw-bg-sunken">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      className="eyebrow border-b border-pw-border-subtle px-4 py-3 font-medium whitespace-nowrap"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 uppercase hover:text-pw-text-primary"
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp className="size-3.5" aria-hidden />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="size-3.5" aria-hidden />
                          ) : (
                            <ChevronsUpDown className="size-3.5 opacity-50" aria-hidden />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="border-b border-pw-border-subtle last:border-0">
                  {table.getVisibleLeafColumns().map((c) => (
                    <td key={c.id} className="px-4 py-3.5">
                      <span className="block h-3.5 w-3/4 animate-pulse rounded-pw-xs bg-pw-brand-sage" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="px-4 py-12 text-center text-pw-text-secondary">
                  {emptyState ?? emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-pw-border-subtle last:border-0 hover:bg-admin-canvas",
                    onRowClick && "cursor-pointer focus-visible:bg-admin-canvas focus-visible:outline-none",
                  )}
                  {...(onRowClick && {
                    tabIndex: 0,
                    onClick: () => onRowClick(row.original),
                    onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === "Enter" && e.target === e.currentTarget) onRowClick(row.original);
                    },
                  })}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle">
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-pw-text-secondary">
        <span>
          {first}–{last} of {filteredCount}
          {hasFilters && ` (filtered from ${data.length})`}
        </span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            Rows
            <select
              value={pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="h-8 rounded-pw-xs border border-pw-border-subtle bg-pw-bg-surface px-2"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <span className="px-2">
            Page {table.getPageCount() === 0 ? 0 : pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <PageButton label="Previous page" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            <ChevronLeft className="size-4" />
          </PageButton>
          <PageButton label="Next page" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            <ChevronRight className="size-4" />
          </PageButton>
        </div>
      </div>
    </div>
  );
}

function PageButton({
  label,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-pw-xs border border-pw-border-subtle bg-pw-bg-surface text-pw-text-primary hover:bg-pw-bg-sunken disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
      {...props}
    />
  );
}
