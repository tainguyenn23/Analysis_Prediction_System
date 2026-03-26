/* eslint-disable react-hooks/rules-of-hooks */
import { useState, useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import { FilterBar, type FilterState } from "@/components/dashboard/FilterBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { analysisService } from "@/services/analysis.service";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import type { RecordItem } from "@/types/analysis.types";
import { ExportRecordsButton } from "@/components/records/ExportRecordsButton";


const columnHelper = createColumnHelper<RecordItem>();

const columns = [
  columnHelper.accessor("date", {
    header: "Ngày",
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor("product", {
    header: "Sản phẩm",
    cell: (info) => info.getValue(),
  }),
  columnHelper.accessor("category", {
    header: "Danh mục",
    cell: (info) => info.getValue() || "-",
  }),
  columnHelper.accessor("region", {
    header: "Khu vực",
    cell: (info) => info.getValue() || "-",
  }),
  columnHelper.accessor("quantity", {
    header: "Số lượng",
    cell: (info) => formatNumber(info.getValue()),
  }),
  columnHelper.accessor("unit_price", {
    header: "Đơn giá",
    cell: (info) => (info.getValue() ? formatCurrency(info.getValue()!) : "-"),
  }),
  columnHelper.accessor("cost_price", {
    header: "Giá vốn",
    cell: (info) => (info.getValue() ? formatCurrency(info.getValue()!) : "-"),
  }),
  columnHelper.accessor("promotion_percent", {
    header: "KM (%)",
    cell: (info) => {
      const value = info.getValue();
      return value ? `${value.toFixed(1)}%` : "-";
    },
  }),
  columnHelper.accessor("revenue", {
    header: "Doanh thu",
    cell: (info) => {
      const revenue = info.getValue();
      const row = info.row.original;
      // Fallback: calculate from unit_price * quantity if revenue is 0 or missing
      if (!revenue || parseFloat(String(revenue)) === 0) {
        if (row.unit_price && row.quantity) {
          const calculated = parseFloat(String(row.unit_price)) * row.quantity;
          return formatCurrency(calculated);
        }
      }
      return formatCurrency(revenue);
    },
  }),
  columnHelper.accessor("profit", {
    header: "Lợi nhuận",
    cell: (info) => (info.getValue() ? formatCurrency(info.getValue()!) : "-"),
  }),
];

export const RecordsPage = () => {
  const { fileId } = useParams<{ fileId: string }>();
  const [page, setPage] = useState(1);
  const tableRef = useRef<HTMLDivElement>(null);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>({
    category: "",
    region: "",
    start_date: "",
    end_date: "",
    search: "",
  });

  const pageSize = 20;

  // Normalize filters: convert "__all_" to empty string for API
  const normalizeFilters = (filters: FilterState) => {
    return {
      category: filters.category === "__all_" ? "" : filters.category,
      region: filters.region === "__all_" ? "" : filters.region,
      start_date: filters.start_date,
      end_date: filters.end_date,
      search: filters.search,
    };
  };

  // Fetch records with filters
  const {
    data: recordsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["records", fileId, page, appliedFilters],
    queryFn: () =>
      analysisService.getRecords(Number(fileId), {
        page,
        page_size: pageSize,
        ...normalizeFilters(appliedFilters),
      }),
    enabled: !!fileId,
    placeholderData: (previousData) => previousData,
  });

  const table = useReactTable({
    data: recordsData?.results || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleApplyFilters = (filters: FilterState) => {
    setPage(1);
    setAppliedFilters(filters);
  };

  const handleClearFilters = () => {
    setPage(1);
    setAppliedFilters({
      category: "",
      region: "",
      start_date: "",
      end_date: "",
      search: "",
    });
  };

  if (!fileId) {
    return (
      <div className="max-w-7xl">
        <Card className="p-8 text-center">
          <p className="text-gray-600">Không tìm thấy file.</p>
        </Card>
      </div>
    );
  }

  const totalPages = Math.ceil((recordsData?.count || 0) / pageSize);
  const hasNextPage = (recordsData?.results.length || 0) >= pageSize;

  // Smooth scroll to table on page change
  useEffect(() => {
    if (page > 1 && tableRef.current) {
      tableRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [page]);

  return (
    <div className="max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Bản ghi dữ liệu</h1>
        <p className="text-gray-600 mt-2">
          Xem và lọc dữ liệu bán hàng chi tiết
        </p>
      </div>

      {/* Filter Bar */}
      <FilterBar
        fileId={fileId}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
        isLoading={isLoading}
      />

      {/* Toolbar with Export Button */}
      <div className="flex justify-between items-center mb-4">
        <div className="text-sm text-gray-600">
          {recordsData?.count ? (
            <>
              Tổng số: <span className="font-semibold">{recordsData.count}</span> bản ghi
            </>
          ) : (
            'Đang tải...'
          )}
        </div>
        <ExportRecordsButton
          fileId={fileId}
          filters={appliedFilters}
          disabled={isLoading || !recordsData?.count}
        />
      </div>

      {/* Records Table */}
      <div ref={tableRef}>
        <Card className="p-6">
          {error ? (
            <div className="text-center py-8">
              <p className="text-red-600">Không thể tải danh sách bản ghi.</p>
            </div>
          ) : isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recordsData?.results.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Không có bản ghi nào.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <TableHead key={header.id}>
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id}>
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-gray-600">
                  Trang {page} / {totalPages || 1}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1 || isLoading}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!hasNextPage || isLoading}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
