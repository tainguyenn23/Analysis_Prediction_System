import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { FileUploader } from '@/components/dashboard/FileUploader';
import { FileList } from '@/components/dashboard/FileList';
import { analysisService } from '@/services/analysis.service';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export const DashboardHome = () => {
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const { data: files, isLoading, refetch } = useQuery({
        queryKey: ['files'],
        queryFn: analysisService.getFiles,
    });

    const handleUploadSuccess = () => {
        refetch();
    };

    const handleFileDeleted = () => {
        refetch();
    };

    return (
        <div className="max-w-5xl">
            <div className="mb-8 flex items-start justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Bảng điều khiển</h1>
                    <p className="text-gray-600 mt-2">
                        Tải lên và quản lý file phân tích dữ liệu bán hàng
                    </p>
                </div>

                {/* Data Notice Button */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="destructive" size="lg" className="gap-2">
                            <AlertTriangle className="h-5 w-5" />
                            Chú ý dữ liệu
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="text-xl">Yêu cầu dữ liệu & Mapping cột</DialogTitle>
                            <DialogDescription className="sr-only">
                                Thông tin về cấu trúc dữ liệu và mapping cột
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-6 mt-4">
                            {/* Required Columns */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm">BẮT BUỘC</span>
                                    Cột bắt buộc
                                </h3>
                                <ul className="space-y-2 ml-4">
                                    <li className="flex items-start gap-2">
                                        <span className="text-red-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Order_Date</span>
                                            <span className="text-gray-600"> - Ngày đặt hàng</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-red-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Product_Name</span>
                                            <span className="text-gray-600"> - Tên sản phẩm</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-red-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Quantity</span>
                                            <span className="text-gray-600"> - Số lượng</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-red-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Unit_Price</span>
                                            <span className="text-gray-600"> - Đơn giá</span>
                                        </div>
                                    </li>
                                </ul>
                            </div>

                            {/* Optional Columns */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">TÙY CHỌN</span>
                                    Cột tùy chọn (tự động thêm nếu thiếu)
                                </h3>
                                <ul className="space-y-2 ml-4">
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Cost_Price</span>
                                            <span className="text-gray-600"> - Giá vốn: </span>
                                            <span className="text-sm italic">mặc định 70% Unit_Price nếu thiếu</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Promotion</span>
                                            <span className="text-gray-600"> - Khuyến mãi: </span>
                                            <span className="text-sm italic">mặc định 0</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Region</span>
                                            <span className="text-gray-600"> - Vùng miền: </span>
                                            <span className="text-sm italic">mặc định "Unknown"</span>
                                        </div>
                                    </li>
                                    <li className="flex items-start gap-2">
                                        <span className="text-blue-500 mt-1">•</span>
                                        <div>
                                            <span className="font-medium">Category</span>
                                            <span className="text-gray-600"> - Danh mục: </span>
                                            <span className="text-sm italic">mặc định "Chưa phân loại"</span>
                                        </div>
                                    </li>
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">THÔNG MINH</span>
                                    Mapping thông minh
                                </h3>
                                <div className="ml-4 space-y-3">
                                    <p className="text-gray-700 text-sm">
                                        Hệ thống hỗ trợ mapping nhiều tên cột khác nhau (VN/EN) về tên chuẩn trong database.
                                        Tên cột sẽ được chuẩn hóa (loại bỏ khoảng trắng, chuyển thành chữ thường) trước khi so khớp.
                                    </p>

                                    <div className="space-y-2 text-sm">
                                        <div className="bg-gray-50 p-3 rounded">
                                            <p className="font-medium text-gray-900 mb-1">Ví dụ các alias phổ biến:</p>
                                            <ul className="space-y-1 ml-4">
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Order_Date:</span> date, ngày, order_date, transaction_date, ngày đặt hàng...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Product_Name:</span> product, tên sản phẩm, product_name, item...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Quantity:</span> qty, sl, so_luong, số lượng, amount...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Unit_Price:</span> giá, đơn giá, unit_price, price, gia...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Promotion:</span> discount, khuyến mãi, khuyen_mai, giảm giá...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Cost_Price:</span> cost, giá vốn, gia_von, cost_price...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Region:</span> region, location, city, vùng, vung, khu vực...
                                                </li>
                                                <li className="text-gray-700">
                                                    <span className="font-medium">Category:</span> category, danh mục, danh_muc, loại...
                                                </li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Close Button */}
                            <div className="flex justify-end pt-4 border-t">
                                <Button onClick={() => setIsDialogOpen(false)}>
                                    Đóng
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {/* File Uploader */}
            <div className="mb-8">
                <FileUploader onUploaded={handleUploadSuccess} />
            </div>

            {/* File List */}
            <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    File đã tải lên ({files?.length || 0})
                </h2>

                {isLoading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </div>
                ) : (
                    <FileList
                        files={files || []}
                        onFileDeleted={handleFileDeleted}
                    />
                )}
            </div>
        </div>
    );
};
