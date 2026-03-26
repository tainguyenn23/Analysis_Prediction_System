import { Trash2, FileText, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { analysisService, type UploadedFile } from '@/services/analysis.service';
import { cn } from '@/lib/utils';

interface FileListProps {
    files: UploadedFile[];
    onFileDeleted?: () => void;
}

const statusConfig = {
    UPLOADED: { label: 'Đã tải lên', className: 'bg-blue-100 text-blue-800' },
    PROCESSING: { label: 'Đang xử lý', className: 'bg-yellow-100 text-yellow-800' },
    COMPLETED: { label: 'Hoàn tất', className: 'bg-green-100 text-green-800' },
    FAILED: { label: 'Thất bại', className: 'bg-red-100 text-red-800' },
};

export const FileList = ({ files, onFileDeleted }: FileListProps) => {
    const navigate = useNavigate();
    const { toast } = useToast();

    const handleDelete = async (id: number, fileName: string) => {
        if (!confirm(`Bạn có chắc muốn xóa file "${fileName}"?`)) return;

        try {
            await analysisService.deleteFile(id);
            toast({
                title: 'Đã xóa',
                description: `File "${fileName}" đã được xóa`,
            });
            onFileDeleted?.();
        } catch (error) {
            toast({
                title: 'Lỗi',
                description: 'Không thể xóa file',
                variant: 'destructive',
            });
            console.log(error)
        }
    };

    const handleViewFile = (file: UploadedFile) => {
        navigate(`/dashboard/${file.id}`);
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const formatDate = (dateString: string): string => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (files.length === 0) {
        return (
            <Card className="p-12">
                <div className="text-center text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                    <p className="font-medium">Chưa có file nào</p>
                    <p className="text-sm mt-1">Hãy tải lên file CSV đầu tiên của bạn</p>
                </div>
            </Card>
        );
    }

    return (
        <div className="space-y-3">
            {files.map((file) => {
                const status = statusConfig[file.status] || {
                    label: 'Không rõ',
                    className: 'bg-gray-100 text-gray-800',
                };
                const canView = file.status === 'COMPLETED';

                return (
                    <Card
                        key={file.id}
                        className={cn(
                            'p-4 flex items-center justify-between hover:shadow-md transition-shadow',
                            canView && 'cursor-pointer'
                        )}
                        onClick={() => canView && handleViewFile(file)}
                    >
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                            <FileText className="h-8 w-8 text-gray-400 flex-shrink-0" />

                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                    {file.original_name}
                                </p>
                                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                                    <span>{formatFileSize(file.file_size)}</span>
                                    <span>•</span>
                                    <span>{formatDate(file.uploaded_at)}</span>
                                    {file.records_count && (
                                        <>
                                            <span>•</span>
                                            <span>{file.records_count.toLocaleString()} bản ghi</span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <Badge className={status.className} variant="secondary">
                                {status.label}
                            </Badge>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewFile(file);
                                }}
                                title="Xem"
                            >
                                <Eye className="h-4 w-4 mr-1" />
                                Xem
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(file.id, file.original_name);
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Xóa"
                            >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Xóa
                            </Button>
                        </div>
                    </Card>
                );
            })}
        </div>
    );
};
