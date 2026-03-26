import { useEffect, useState } from 'react';
import { Loader2, UserCog } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { userService } from '@/services/user.service';
import type { User, UserUpdateRequest } from '@/types/auth.types';

interface UserEditModalProps {
    user: User | null;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

interface FormState {
    email: string;
    first_name: string;
    last_name: string;
}

const buildInitialForm = (user: User): FormState => ({
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
});

// Chỉ gửi những field thực sự thay đổi so với dữ liệu gốc
const buildPayload = (form: FormState, original: User): UserUpdateRequest => {
    const payload: UserUpdateRequest = {};
    if (form.email !== original.email) payload.email = form.email;
    if (form.first_name !== original.first_name) payload.first_name = form.first_name;
    if (form.last_name !== original.last_name) payload.last_name = form.last_name;
    return payload;
};

export const UserEditModal = ({ user, isOpen, onClose, onSuccess }: UserEditModalProps) => {
    const { toast } = useToast();
    const [form, setForm] = useState<FormState>({ email: '', first_name: '', last_name: '' });
    const [errors, setErrors] = useState<Partial<FormState>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Load dữ liệu cũ mỗi khi mở modal với user mới
    useEffect(() => {
        if (user) setForm(buildInitialForm(user));
        setErrors({});
    }, [user, isOpen]);

    const handleChange = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm(prev => ({ ...prev, [field]: e.target.value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
    };

    const validate = (): boolean => {
        const nextErrors: Partial<FormState> = {};
        if (!form.email.trim()) {
            nextErrors.email = 'Email không được để trống.';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
            nextErrors.email = 'Email không hợp lệ.';
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !validate()) return;

        const payload = buildPayload(form, user);

        // Không có gì thay đổi — đóng modal luôn
        if (Object.keys(payload).length === 0) {
            onClose();
            return;
        }

        setIsSubmitting(true);
        try {
            await userService.updateUser(user.id, payload);
            toast({ title: 'Cập nhật thành công', description: `Thông tin của ${user.username} đã được lưu.` });
            onSuccess();
            onClose();
        } catch (err: any) {
            const serverEmail = err.response?.data?.email?.[0];
            if (serverEmail) {
                setErrors({ email: serverEmail });
            } else {
                toast({
                    title: 'Cập nhật thất bại',
                    description: err.response?.data?.detail || 'Đã xảy ra lỗi, vui lòng thử lại.',
                    variant: 'destructive',
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
            <DialogContent className="sm:max-w-md backdrop-blur-sm">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg">
                        <UserCog className="h-5 w-5 text-primary" />
                        Chỉnh sửa thông tin
                    </DialogTitle>
                    <DialogDescription>
                        Tài khoản: <span className="font-medium text-foreground">{user?.username}</span>
                    </DialogDescription>
                </DialogHeader>

                <form id="user-edit-form" onSubmit={handleSubmit} noValidate>
                    <div className="grid gap-5 py-2">
                        {/* First name + Last name trên cùng 1 hàng */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="first_name">Họ</Label>
                                <Input
                                    id="first_name"
                                    value={form.first_name}
                                    onChange={handleChange('first_name')}
                                    placeholder="Nguyễn"
                                    disabled={isSubmitting}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="last_name">Tên</Label>
                                <Input
                                    id="last_name"
                                    value={form.last_name}
                                    onChange={handleChange('last_name')}
                                    placeholder="Văn A"
                                    disabled={isSubmitting}
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="email">
                                Email <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange('email')}
                                placeholder="example@email.com"
                                disabled={isSubmitting}
                                className={errors.email ? 'border-destructive focus-visible:ring-destructive' : ''}
                            />
                            {errors.email && (
                                <p className="text-xs text-destructive">{errors.email}</p>
                            )}
                        </div>
                    </div>
                </form>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Hủy
                    </Button>
                    <Button
                        type="submit"
                        form="user-edit-form"
                        disabled={isSubmitting}
                    >
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Lưu thay đổi
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
