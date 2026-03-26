/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { analysisService } from "@/services/analysis.service";
import { parseDecimal, formatCurrency } from "@/lib/formatters";
import { ClusteringTab } from "./ClusteringTab";

interface ChartPanelProps {
  fileId: string;
  filters?: Record<string, any>;
}

const COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82ca9d",
];

// Custom tooltip for currency formatting
const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey?: string;
    payload: { date?: string; name?: string; profit?: number; quantity?: number };
  }>;
}) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;

    return (
      <div className="bg-white p-3 border rounded shadow-lg">
        <p className="font-medium">
          {data.date || data.name}
        </p>
        {payload.map((entry, index) => {
          let label = entry.name;
          if (entry.name === "revenue" || entry.dataKey === "revenue") {
            label = "Doanh thu";
          } else if (entry.name === "profit" || entry.dataKey === "profit") {
            label = "Lợi nhuận";
          } else if (entry.name === "value" || entry.dataKey === "value") {
            label = "Doanh thu";
          } else if (entry.name && entry.name === data.name) {
            // Khi hover vào PieChart, entry.name thường là tên danh mục/khu vực (VD: "Laptop", "Hà Nội")
            label = "Doanh thu";
          }

          return (
            <p key={index} style={{ color: entry.color }}>
              {label}: {formatCurrency(entry.value)}
            </p>
          );
        })}
        {/* Hiển thị thêm profit và quantity nếu có */}
        {data.profit !== undefined && (
          <p className="text-green-600">Lợi nhuận: {formatCurrency(data.profit)}</p>
        )}
        {data.quantity !== undefined && (
          <p className="text-blue-600">Số lượng: {data.quantity.toLocaleString('vi-VN')}</p>
        )}
      </div>
    );
  }
  return null;
};
export const ChartPanel = ({ fileId, filters = {} }: ChartPanelProps) => {
  const {
    data: chartsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["charts", fileId, filters],
    queryFn: () => analysisService.getCharts(Number(fileId), filters),
    enabled: !!fileId,
    placeholderData: (previousData) => previousData,
  });

  if (isLoading && !chartsData) {
    return (
      <Card className="p-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-96 w-full" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <p className="text-red-600 text-center">
          Không thể tải dữ liệu biểu đồ.
        </p>
      </Card>
    );
  }

  if (!chartsData) {
    return (
      <Card className="p-6">
        <p className="text-gray-500 text-center">Chưa có dữ liệu biểu đồ.</p>
      </Card>
    );
  }

  // Process revenue over time data
  const revenueData =
    chartsData.revenue_over_time?.map(
      (item: {
        date: string;
        revenue: string | number;
        profit?: string | number;
      }) => ({
        date: item.date,
        revenue: parseDecimal(item.revenue),
        profit: item.profit ? parseDecimal(item.profit) : 0,
      })
    ) || [];

  // Process top products data
  const productsData =
    chartsData.top_products?.map(
      (item: { product_name?: string; total_revenue: string | number;
        total_profit?: string | number;
        total_quantity?: number;
        
      }) => ({
        name: item.product_name || "Unknown",
        value: parseDecimal(item.total_revenue),
        profit: item.total_profit ? parseDecimal(item.total_profit) : 0,
        quantity: item.total_quantity || 0,
      })
    ) || [];

  // Process category breakdown
  const categoryData =
    chartsData.category_breakdown?.map(
      (item: { category?: string; total_revenue: string | number }) => ({
        name: item.category || "Unknown",
        value: parseDecimal(item.total_revenue),
      })
    ) || [];

  // region breakdown
  const regionData =
    chartsData.region_breakdown?.map(
      (item: { region?: string; total_revenue: string | number }) => ({
        name: item.region || "Unknown",
        value: parseDecimal(item.total_revenue),
      })
    ) || [];

  const compact = (n: number) =>
    new Intl.NumberFormat("vi-VN", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n);

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">
        Biểu đồ phân tích
      </h2>

      <Tabs defaultValue="revenue" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="revenue">Doanh thu theo thời gian</TabsTrigger>
          <TabsTrigger value="products">Top sản phẩm</TabsTrigger>
          <TabsTrigger value="categories">Theo danh mục</TabsTrigger>
          <TabsTrigger value="regions">Theo khu vực</TabsTrigger>
          <TabsTrigger value="clustering">Phân cụm (K-means)</TabsTrigger>
        </TabsList>

        {/* Revenue Over Time - Line Chart */}
        <TabsContent value="revenue" className="mt-6">
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                interval={0}
                height={60}
                angle={-15}
                textAnchor="end"
                tickMargin={10}
              />
              <YAxis width={55} tickFormatter={(v) => compact(Number(v))} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) =>
                  value === "revenue" ? "Doanh thu" : "Lợi nhuận"
                }
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#8884d8"
                strokeWidth={2}
                name="revenue"
              />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="#82ca9d"
                strokeWidth={2}
                name="profit"
              />
            </LineChart>
          </ResponsiveContainer>
        </TabsContent>

        {/* Top Products - Bar Chart */}
        <TabsContent value="products" className="mt-6">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={productsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                padding={{ left: 20, right: 20 }}
                interval={0}
                angle={-9}
                textAnchor="end"
                height={60}
                tickMargin={10}
              />
              <YAxis width={55} tickFormatter={(v) => compact(Number(v))} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={() => "Doanh thu"} />
              <Bar dataKey="value" fill="#8884d8" name="value" />
            </BarChart>
          </ResponsiveContainer>
        </TabsContent>

        {/* Category Breakdown - Pie Chart */}
        <TabsContent value="categories" className="mt-6">
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => entry.name}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryData.map((_:any, index: any) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </TabsContent>

        {/* Region Breakdown - Pie Chart */}
        <TabsContent value="regions" className="mt-6">
          <ResponsiveContainer width="100%" height={400}>
            <PieChart>
              <Pie
                data={regionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => entry.name}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {regionData.map((_:any, index: any) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </TabsContent>

        {/* K-means Clustering Tab */}
        <TabsContent value="clustering" className="mt-6">
          <ClusteringTab fileId={fileId} />
        </TabsContent>
      </Tabs>
    </Card>
  );
};
