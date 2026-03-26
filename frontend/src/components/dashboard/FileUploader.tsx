import {useCallback, useState} from 'react';
import {useDropzone} from 'react-dropzone';
import {Upload, FileCheck} from 'lucide-react';
import {Card} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {useToast} from '@/hooks/use-toast';
import {analysisService} from '@/services/analysis.service';
import {cn} from '@/lib/utils';

interface FileUploaderProps {
    onUploaded?: () => void;
}

export const FileUploader = ({onUploaded}: FileUploaderProps) => {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const {toast} = useToast();

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        if (acceptedFiles.length === 0) return;

        const file = acceptedFiles[0];
        setSelectedFile(file);

        // Validate file type
        const name = file.name.toLowerCase();
        const isValid =
            name.endsWith('.csv') ||
            name.endsWith('.xlsx') ||
            name.endsWith('.xls');

        if (!isValid) {
            toast({
                title: 'Lỗi định dạng',
                description: 'Chỉ chấp nhận file CSV hoặc Excel (.xlsx, .xls)',
                variant: 'destructive',
            });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            await analysisService.uploadFile(file, (percent) => {
                setUploadProgress(percent);
            });

            toast({
                title: 'Tải lên thành công',
                description: `File "${file.name}" đã được tải lên`,
            });

            // Reset state
            setSelectedFile(null);
            setUploadProgress(0);

            // Notify parent
            onUploaded?.();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            toast({
                title: 'Lỗi tải lên',
                description: error.response?.data?.detail || 'Không thể tải file lên',
                variant: 'destructive',
            });
        } finally {
            setIsUploading(false);
        }
    }, [toast, onUploaded]);

    const {getRootProps, getInputProps, isDragActive} = useDropzone({
        onDrop,
        accept: {
            'text/csv': ['.csv'],
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
              'application/vnd.ms-excel': ['.xls'],
        },
        maxFiles: 1,
        disabled: isUploading,
    });

    return (
        <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Tải lên dữ liệu</h2>

            <div
                {...getRootProps()}
                className={cn(
                    'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
                    isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary',
                    isUploading && 'opacity-50 cursor-not-allowed'
                )}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center gap-4">
                    {isUploading ? (
                        <>
                            <FileCheck className="h-12 w-12 text-primary animate-pulse"/>
                            <div className="w-full max-w-xs">
                                <p className="text-sm text-gray-600 mb-2">
                                    Đang tải lên... {uploadProgress}%
                                </p>
                                {/* Progress bar */}
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                    <div
                                        className="bg-primary h-2 rounded-full transition-all duration-300"
                                        style={{width: `${uploadProgress}%`}}
                                    />
                                </div>
                                {selectedFile && (
                                    <p className="text-xs text-gray-500 mt-2">{selectedFile.name}</p>
                                )}
                            </div>
                        </>
                    ) : isDragActive ? (
                        <>
                            <Upload className="h-12 w-12 text-primary"/>
                            <p className="text-sm text-gray-600">Thả file vào đây...</p>
                        </>
                    ) : (
                        <>
                            <Upload className="h-12 w-12 text-gray-400"/>
                            <div>
                                <p className="text-sm font-medium text-gray-700">
                                    Kéo thả file CSV, Excel vào đây hoặc bấm để chọn file
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    Chỉ chấp nhận file CSV hoặc Excel (.xlsx, .xls)
                                </p>
                            </div>
                            <Button type="button" variant="outline" size="sm">
                                Chọn file
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </Card>
    );
};
