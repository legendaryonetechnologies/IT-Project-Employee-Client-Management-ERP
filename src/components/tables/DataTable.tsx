import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
} from 'lucide-react';
import { Button, Input, NativeSelect } from '@/components/ui/primitives';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { cn } from '@/utils/cn';
import { useUIStore } from '@/stores/uiStore';
import { toast } from 'sonner';

interface DataTableProps<TData extends Record<string, unknown> | object> {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  filterComponent?: React.ReactNode;
  exportTitle?: string;
  exportFilename?: string;
  exportColumns?: { header: string; accessor: (row: TData) => string | number }[];
  onRowClick?: (row: TData) => void;
  pageSize?: number;
  emptyText?: string;
}

export function DataTable<TData extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  filterComponent,
  exportTitle,
  exportFilename,
  exportColumns,
  onRowClick,
  pageSize = 10,
  emptyText = 'No matching records found.',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const density = useUIStore((s) => s.tableDensity);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const filteredRows = useMemo(
    () => table.getFilteredRowModel().rows.map((r) => r.original),
    [table.getFilteredRowModel().rows]
  );

  const handleCSV = () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((r) => exportColumns.map((c) => c.accessor(r)));
    exportToCSV(exportFilename ?? 'leo-export', headers, rows);
    toast.success('CSV exported successfully');
  };

  const handleExcel = async () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((r) => exportColumns.map((c) => c.accessor(r)));
    await exportToExcel(exportFilename ?? 'leo-export', exportTitle ?? 'Report', headers, rows);
    toast.success('Excel exported successfully');
  };

  const handlePDF = () => {
    if (!exportColumns) return;
    const headers = exportColumns.map((c) => c.header);
    const rows = filteredRows.map((r) => exportColumns.map((c) => c.accessor(r)));
    exportToPDF(
      exportFilename ?? 'leo-export',
      exportTitle ?? 'Export Report',
      `Filtered records: ${filteredRows.length} • Generated ${new Date().toLocaleDateString('en-IN')}`,
      headers,
      rows
    );
    toast.success('PDF exported successfully');
  };

  return (
    <div className="rounded-[10px] border border-border bg-card shadow-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border px-4 py-3 bg-surface">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-[13px]"
            />
          </div>
          {filterComponent}
        </div>
        {exportColumns && (
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Excel</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </Button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-secondary/70 text-muted-foreground border-b border-border">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={cn(
                        'whitespace-nowrap px-3.5 text-[11.5px] font-semibold uppercase tracking-wider',
                        density === 'compact' ? 'py-2' : 'py-2.5',
                        canSort && 'cursor-pointer select-none hover:text-foreground'
                      )}
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/70">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(
                    'transition-colors hover:bg-accent/40',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={cn(
                        'px-3.5 text-[13px] text-foreground align-middle',
                        density === 'compact' ? 'py-1.5' : 'py-2.5'
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-border px-4 py-2.5 bg-surface text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Showing {table.getRowModel().rows.length} of {filteredRows.length} records
          </span>
          <NativeSelect
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="h-7 w-[74px] text-xs"
            aria-label="Rows per page"
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / pg
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="tabular-nums mr-1">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
