"use client";

import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel,
  useReactTable, type ColumnDef, type RowData,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, SearchX, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Card, EmptyState, Table, Td, Th, numeric } from "./ui/display";
import { Input } from "./ui/form";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    numeric?: boolean;
  }
}

type Props<T> = {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder: string;
  empty: { icon: LucideIcon; title: string; action?: ReactNode };
};

export function DataTable<T>({ data, columns, searchPlaceholder, empty }: Props<T>) {
  const [filter, setFilter] = useState("");
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: { globalFilter: filter },
    onGlobalFilterChange: setFilter,
    globalFilterFn: "includesString",
    // Kolom kosong pada baris pertama tetap bisa dicari.
    getColumnCanGlobalFilter: () => true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
    autoResetPageIndex: false,
  });
  const rows = table.getRowModel().rows;
  const { pageIndex } = table.getState().pagination;

  if (data.length === 0) {
    return (
      <Card>
        <EmptyState icon={empty.icon} title={empty.title}>{empty.action}</EmptyState>
      </Card>
    );
  }
  return (
    <Card>
      <div className="flex items-center justify-between gap-3 border-b p-3">
        <Input
          type="search"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          className="max-w-xs"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            table.setPageIndex(0);
          }}
        />
        <span className="whitespace-nowrap text-muted">{table.getFilteredRowModel().rows.length} data</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={SearchX} title="Tidak ada yang cocok dengan pencarian" />
      ) : (
        <Table>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const content = flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <Th
                      key={header.id}
                      className={cn(header.column.columnDef.meta?.numeric && "text-right")}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                    >
                      {header.column.getCanSort() ? (
                        <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={header.column.getToggleSortingHandler()}>
                          {content}
                          {sorted === "asc" && <ArrowUp className="size-3" />}
                          {sorted === "desc" && <ArrowDown className="size-3" />}
                        </button>
                      ) : content}
                    </Th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-hover">
                {row.getVisibleCells().map((cell) => (
                  <Td key={cell.id} className={cn(cell.column.columnDef.meta?.numeric && numeric)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-end gap-2 p-3 text-muted">
          Halaman {pageIndex + 1} dari {table.getPageCount()}
          <Button variant="outline" size="icon" aria-label="Halaman sebelumnya" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label="Halaman berikutnya" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
            <ChevronRight />
          </Button>
        </div>
      )}
    </Card>
  );
}
