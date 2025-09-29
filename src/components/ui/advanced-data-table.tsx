'use client';

import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  Table as TanStackTable,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import * as React from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  MoreHorizontal,
  Search,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface DataTableToolbarProps<TData> {
  table: TanStackTable<TData>;
  searchKey?: string;
  searchPlaceholder?: string;
  showSearch?: boolean;
  showColumnVisibility?: boolean;
  showRowSelection?: boolean;
  additionalFilters?: React.ReactNode;
}

function DataTableToolbar<TData>({
  table,
  searchKey,
  searchPlaceholder = 'Search...',
  showSearch = true,
  showColumnVisibility = true,
  showRowSelection = false,
  additionalFilters,
}: DataTableToolbarProps<TData>) {
  const { t } = useTranslation();

  return (
    <div className='flex items-center justify-between space-x-2'>
      <div className='flex flex-1 items-center space-x-2'>
        {showSearch && searchKey && (
          <div className='relative max-w-sm'>
            <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
            <Input
              placeholder={searchPlaceholder}
              value={
                (table.getColumn(searchKey)?.getFilterValue() as string) ?? ''
              }
              onChange={event =>
                table.getColumn(searchKey)?.setFilterValue(event.target.value)
              }
              className='pl-10'
            />
          </div>
        )}

        {additionalFilters}

        {showRowSelection &&
          table.getFilteredSelectedRowModel().rows.length > 0 && (
            <div className='flex items-center space-x-2'>
              <Badge variant='secondary'>
                {table.getFilteredSelectedRowModel().rows.length} selected
              </Badge>
            </div>
          )}
      </div>

      {showColumnVisibility && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant='outline' size='sm' className='ml-auto'>
              <Filter className='mr-2 h-4 w-4' />
              {t('common.columns')}
              <ChevronDown className='ml-2 h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-[200px]'>
            {table
              .getAllColumns()
              .filter(column => column.getCanHide())
              .map(column => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className='capitalize'
                    checked={column.getIsVisible()}
                    onCheckedChange={value => column.toggleVisibility(!!value)}
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                );
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

interface DataTablePaginationProps<TData> {
  table: TanStackTable<TData>;
  showSelection?: boolean;
}

function DataTablePagination<TData>({
  table,
  showSelection = false,
}: DataTablePaginationProps<TData>) {
  const { t } = useTranslation();

  return (
    <div className='flex items-center justify-between px-2'>
      <div className='flex-1 text-sm text-muted-foreground'>
        {showSelection && (
          <>
            {table.getFilteredSelectedRowModel().rows.length} of{' '}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </>
        )}
        {!showSelection && (
          <>
            {t('common.showing')}{' '}
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}{' '}
            {t('common.to')}{' '}
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              table.getFilteredRowModel().rows.length
            )}{' '}
            {t('common.of')} {table.getFilteredRowModel().rows.length}{' '}
            {t('common.entries')}
          </>
        )}
      </div>
      <div className='flex items-center space-x-6 lg:space-x-8'>
        <div className='flex items-center space-x-2'>
          <p className='text-sm font-medium'>{t('common.rowsPerPage')}</p>
          <select
            value={table.getState().pagination.pageSize}
            onChange={e => {
              table.setPageSize(Number(e.target.value));
            }}
            className='h-8 w-[70px] border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors rounded-md'
          >
            {[10, 20, 30, 40, 50].map(pageSize => (
              <option key={pageSize} value={pageSize}>
                {pageSize}
              </option>
            ))}
          </select>
        </div>
        <div className='flex w-[100px] items-center justify-center text-sm font-medium'>
          {t('common.page')} {table.getState().pagination.pageIndex + 1}{' '}
          {t('common.of')} {table.getPageCount()}
        </div>
        <div className='flex items-center space-x-2'>
          <Button
            variant='outline'
            className='hidden h-8 w-8 p-0 lg:flex'
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>Go to first page</span>
            <ChevronLeft className='h-4 w-4' />
            <ChevronLeft className='h-4 w-4 -ml-2' />
          </Button>
          <Button
            variant='outline'
            className='h-8 w-8 p-0'
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>Go to previous page</span>
            <ChevronLeft className='h-4 w-4' />
          </Button>
          <Button
            variant='outline'
            className='h-8 w-8 p-0'
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>Go to next page</span>
            <ChevronRight className='h-4 w-4' />
          </Button>
          <Button
            variant='outline'
            className='hidden h-8 w-8 p-0 lg:flex'
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>Go to last page</span>
            <ChevronRight className='h-4 w-4' />
            <ChevronRight className='h-4 w-4 -ml-2' />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface AdvancedDataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchKey?: string;
  searchPlaceholder?: string;
  showPagination?: boolean;
  showColumnVisibility?: boolean;
  showSearch?: boolean;
  showRowSelection?: boolean;
  pageSize?: number;
  emptyState?: {
    icon?: React.ReactNode;
    title?: string;
    description?: string;
    action?: React.ReactNode;
  };
  additionalFilters?: React.ReactNode;
  loading?: boolean;
  onRowClick?: (row: TData) => void;
  className?: string;
}

export function AdvancedDataTable<TData, TValue>({
  columns,
  data,
  searchKey,
  searchPlaceholder = 'Search...',
  showPagination = true,
  showColumnVisibility = true,
  showSearch = true,
  showRowSelection = false,
  pageSize = 10,
  emptyState,
  additionalFilters,
  loading = false,
  onRowClick,
  className,
}: AdvancedDataTableProps<TData, TValue>) {
  const { t } = useTranslation();
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    initialState: {
      pagination: {
        pageSize,
      },
    },
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  const defaultEmptyState = {
    icon: <MoreHorizontal className='h-8 w-8 text-gray-400' />,
    title: t('common.noDataFound'),
    description: t('common.noDataDescription'),
  };

  const finalEmptyState = emptyState || defaultEmptyState;

  if (loading) {
    return (
      <div className='space-y-4'>
        {/* Toolbar skeleton */}
        <div className='flex items-center justify-between'>
          <div className='flex space-x-2'>
            <div className='h-10 w-[250px] rounded-md bg-gray-200 animate-pulse' />
            <div className='h-10 w-[100px] rounded-md bg-gray-200 animate-pulse' />
          </div>
          <div className='h-10 w-[120px] rounded-md bg-gray-200 animate-pulse' />
        </div>

        {/* Table skeleton */}
        <div className='rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((_, index) => (
                  <TableHead key={index}>
                    <div className='h-4 bg-gray-200 animate-pulse rounded' />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: pageSize }).map((_, index) => (
                <TableRow key={index}>
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <div className='h-4 bg-gray-200 animate-pulse rounded' />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className || ''}`}>
      {/* Toolbar */}
      <DataTableToolbar<TData>
        table={table}
        searchKey={searchKey}
        searchPlaceholder={searchPlaceholder}
        showSearch={showSearch}
        showColumnVisibility={showColumnVisibility}
        showRowSelection={showRowSelection}
        additionalFilters={additionalFilters}
      />

      {/* Table */}
      <div className='rounded-md border bg-white dark:bg-gray-800'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => {
                  return (
                    <TableHead key={header.id} className='font-semibold'>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={
                    onRowClick
                      ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700'
                      : ''
                  }
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  <div className='flex flex-col items-center justify-center py-8'>
                    {finalEmptyState.icon}
                    <h3 className='mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100'>
                      {finalEmptyState.title}
                    </h3>
                    <p className='mt-1 text-sm text-gray-500 dark:text-gray-400'>
                      {finalEmptyState.description}
                    </p>
                    {(finalEmptyState as any)?.action && (
                      <div className='mt-4'>
                        {(finalEmptyState as any).action}
                      </div>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {showPagination && (
        <DataTablePagination<TData>
          table={table}
          showSelection={showRowSelection}
        />
      )}
    </div>
  );
}
