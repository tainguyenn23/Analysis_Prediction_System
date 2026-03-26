import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    ScatterChart,
    Scatter,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Tooltip as UITooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    analysisService,
    type ClusterItem,
} from "@/services/analysis.service";
import { ClusterBadge } from "@/components/dashboard/ClusterBadge";
import { formatCurrency } from "@/lib/formatters";
import { Info } from "lucide-react";
import type { ReactNode } from "react";

interface ClusteringTabProps {
    fileId: string;
}

const CLUSTER_COLORS = [
    "#0088FE",
    "#00C49F",
    "#FFBB28",
    "#FF8042",
    "#8884D8",
    "#82ca9d",
    "#ffc658",
    "#ff7c7c",
];

// InfoTip helper component (outside main component)
interface InfoTipProps {
    title: string;
    children: ReactNode;
}

const InfoTip = ({ title, children }: InfoTipProps) => {
    return (
        <UITooltip delayDuration={300}>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    className="inline-flex items-center justify-center ml-1.5 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={title}
                >
                    <Info className="h-4 w-4" />
                </button>
            </TooltipTrigger>
            <TooltipContent
                side="top"
                className="max-w-[300px] bg-gray-900 text-white p-3"
            >
                <div className="space-y-2">
                    <p className="font-semibold text-sm">{title}</p>
                    <div className="text-sm leading-relaxed">{children}</div>
                </div>
            </TooltipContent>
        </UITooltip>
    );
};

type ScatterPoint = {
    name: string;
    cluster: number;
    x: number;
    y: number;
};

const ScatterTooltip = ({
    active,
    payload,
}: {
    active?: boolean;
    payload?: Array<{ payload: ScatterPoint }>;
}) => {
    if (!active || !payload || payload.length === 0) return null;

    const d = payload[0].payload;

    return (
        <div className="bg-white p-3 border rounded-lg shadow-md">
            <p className="font-semibold">{d.name}</p>
            <p className="text-sm text-muted-foreground">Cụm: {d.cluster}</p>
            <div className="mt-2 space-y-1 text-sm">
                <p>Doanh thu: {formatCurrency(d.x)}</p>
                <p>Lợi nhuận: {formatCurrency(d.y)}</p>
            </div>
        </div>
    );
};

export const ClusteringTab = ({ fileId }: ClusteringTabProps) => {
    const [selectedK, setSelectedK] = useState<number>(4);

    const {
        data: clusterData,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["clusters", fileId, selectedK],
        queryFn: () => analysisService.getProductClusters(Number(fileId), selectedK),
        enabled: !!fileId,
    });

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-48" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    if (error) {
        return (
            <Card className="p-6">
                <p className="text-red-600 text-center">
                    Không thể tải dữ liệu phân cụm. {(error as Error).message}
                </p>
            </Card>
        );
    }

    if (!clusterData) {
        return (
            <Card className="p-6">
                <p className="text-gray-500 text-center">Chưa có dữ liệu phân cụm.</p>
            </Card>
        );
    }

    // Prepare scatter chart data
    const scatterData = clusterData.items.map((item) => ({
        name: item.name,
        x: item.total_revenue,
        y: item.total_profit,
        cluster: item.cluster,
    }));

    const top10Products = clusterData.items.slice(0, 10);

    return (
        <TooltipProvider>
            <div className="space-y-6">
                {/* K Selector */}
                <div className="flex items-center gap-4">
                    <label className="text-sm font-medium">Số cụm (K):</label>
                    <Select
                        value={selectedK.toString()}
                        onValueChange={(value) => setSelectedK(Number(value))}
                    >
                        <SelectTrigger className="w-32">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="3">3</SelectItem>
                            <SelectItem value="4">4</SelectItem>
                            <SelectItem value="5">5</SelectItem>
                            <SelectItem value="6">6</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Metrics Card */}
                <Card className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Chỉ số phân cụm</h3>
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <p className="text-sm text-gray-600">Số cụm (K)</p>
                            <p className="text-2xl font-bold">{clusterData.k}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-600 flex items-center">
                                Inertia
                                <InfoTip title="Inertia là gì?">
                                    Hiểu đơn giản: Inertia cho biết các sản phẩm trong cùng một
                                    nhóm giống nhau đến mức nào. Nếu các sản phẩm trong một nhóm
                                    có doanh thu, lợi nhuận và giá bán gần giống nhau thì Inertia
                                    sẽ nhỏ. Inertia càng nhỏ → phân nhóm càng gọn. Lưu ý: Chỉ nên
                                    so sánh Inertia khi bạn thay đổi số cụm (K) trong cùng một bộ
                                    dữ liệu.
                                </InfoTip>
                            </p>
                            <p className="text-2xl font-bold">
                                {clusterData.inertia.toFixed(2)}
                            </p>
                        </div>
                        {clusterData.silhouette !== null && (
                            <div>
                                <p className="text-sm text-gray-600 flex items-center">
                                    Silhouette Score
                                    <InfoTip title="Silhouette Score là gì?">
                                        Hiểu đơn giản: chỉ số này cho biết các nhóm sản phẩm có tách
                                        biệt rõ ràng với nhau hay không. Gần 1 → tách rõ, gần 0 →
                                        còn lẫn nhau, nhỏ hơn 0 → phân nhóm không hợp lý. Với dữ liệu
                                        thực tế, Silhouette Score &gt; 0.5 thường được xem là khá
                                        tốt.
                                    </InfoTip>
                                </p>
                                <p className="text-2xl font-bold">
                                    {clusterData.silhouette.toFixed(3)}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Cluster distribution */}
                    <div className="mt-4">
                        <p className="text-sm text-gray-600 mb-2">Phân bố cụm:</p>
                        <div className="flex gap-3 flex-wrap">
                            {clusterData.clusters.map((c) => (
                                <ClusterBadge
                                    key={c.cluster}
                                    label={c.label}
                                    color={c.color}
                                    clusterNumber={c.cluster}
                                />
                            ))}
                        </div>
                    </div>
                </Card>

                {/* Cluster Summary Table - NEW */}
                <Card className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Phân tích đặc điểm cụm</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b">
                                    <th className="text-left py-3 px-2">Cụm</th>
                                    <th className="text-center py-3 px-2">Số SP</th>
                                    <th className="text-right py-3 px-2">% Doanh thu</th>
                                    <th className="text-right py-3 px-2">TB Doanh thu/SP</th>
                                    <th className="text-right py-3 px-2">TB Lợi nhuận/SP</th>
                                    <th className="text-left py-3 px-2 max-w-[200px]">Đặc điểm</th>
                                </tr>
                            </thead>
                            <tbody>
                                {clusterData.clusters.map((cluster) => (
                                    <tr key={cluster.cluster} className="border-b hover:bg-gray-50">
                                        <td className="py-3 px-2">
                                            <ClusterBadge
                                                label={cluster.label}
                                                color={cluster.color}
                                                clusterNumber={cluster.cluster}
                                            />
                                        </td>
                                        <td className="text-center py-3 px-2 font-medium">
                                            {cluster.count}
                                        </td>
                                        <td className="text-right py-3 px-2 font-semibold text-blue-600">
                                            {(cluster.statistics.total_revenue_share * 100).toFixed(1)}%
                                        </td>
                                        <td className="text-right py-3 px-2">
                                            {formatCurrency(cluster.statistics.mean_revenue)}
                                        </td>
                                        <td className="text-right py-3 px-2">
                                            {formatCurrency(cluster.statistics.mean_profit)}
                                        </td>
                                        <td className="py-3 px-2 text-gray-600 text-xs max-w-[200px]">
                                            {cluster.description}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                {/* Scatter Chart */}
                <Card className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-4">
                        <div>
                            <h3 className="text-lg font-semibold">Biểu đồ phân tán</h3>
                            <p className="text-sm text-muted-foreground">
                                Doanh thu (trục X) và Lợi nhuận (trục Y) theo từng cụm sản phẩm
                            </p>
                        </div>
                    </div>

                    <div className="h-[420px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <ScatterChart margin={{ top: 10, right: 24, bottom: 40, left: 24 }}>
                                <CartesianGrid strokeDasharray="3 3" />

                                <XAxis
                                    type="number"
                                    dataKey="x"
                                    name="Doanh thu"
                                    tickFormatter={(v) =>
                                        new Intl.NumberFormat("vi-VN", {
                                            notation: "compact",
                                            maximumFractionDigits: 1,
                                        }).format(Number(v))
                                    }
                                    tickMargin={10}
                                />

                                <YAxis
                                    type="number"
                                    dataKey="y"
                                    name="Lợi nhuận"
                                    tickFormatter={(v) =>
                                        new Intl.NumberFormat("vi-VN", {
                                            notation: "compact",
                                            maximumFractionDigits: 1,
                                        }).format(Number(v))
                                    }
                                    tickMargin={10}
                                    width={70}
                                />

                                <Tooltip content={<ScatterTooltip />} />

                                <Legend
                                    verticalAlign="top"
                                    align="left"
                                    height={36}
                                    iconType="circle"
                                    formatter={(value) => {
                                        const n = Number(String(value).replace("cluster-", ""));
                                        return `Cụm ${n}`;
                                    }}
                                />

                                {clusterData.clusters.map((c) => (
                                    <Scatter
                                        key={c.cluster}
                                        name={`cluster-${c.cluster}`}
                                        data={scatterData.filter((d) => d.cluster === c.cluster)}
                                        fill={CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]}
                                    />
                                ))}
                            </ScatterChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                {/* Top 10 Products Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Top 10 sản phẩm (theo doanh thu)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm table-fixed">
                                <thead>
                                    <tr className="border-b">
                                        <th className="text-left py-3 px-2">Sản phẩm</th>
                                        <th className="text-center py-3 px-2">Cụm</th>
                                        <th className="text-right py-3 px-2">Doanh thu</th>
                                        <th className="text-right py-3 px-2">Lợi nhuận</th>
                                        <th className="text-right py-3 px-2">Số lượng</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {top10Products.map((product: ClusterItem, index: number) => (
                                        <tr key={index} className="border-b hover:bg-gray-50">
                                            <td className="py-3 px-2 text-left">{product.name}</td>
                                            <td className="text-center py-3 px-2">
                                                <ClusterBadge
                                                    label={product.cluster_label}
                                                    color={product.cluster_color}
                                                    clusterNumber={product.cluster}
                                                />
                                            </td>
                                            <td className="text-right py-3 px-2">
                                                {formatCurrency(product.total_revenue)}
                                            </td>
                                            <td className="text-right py-3 px-2">
                                                {formatCurrency(product.total_profit)}
                                            </td>
                                            <td className="text-right py-3 px-2">
                                                {product.total_quantity.toLocaleString("vi-VN")}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </TooltipProvider>
    );
};
