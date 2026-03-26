import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, User, UserCog } from 'lucide-react';
import { storage } from '@/services/storage';
import { userService } from '@/services/user.service';
import { UserEditModal } from '@/components/users/UserEditModal';
import { useToast } from '@/hooks/use-toast';
import type { User as UserType } from '@/types/auth.types';

export const Header = () => {
    const { logout } = useAuth();
    const { toast } = useToast();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<UserType | null>(null);
    const [isFetching, setIsFetching] = useState(false);

    const handleOpenEditModal = async () => {
        const userId = storage.getUserId();
        if (!userId) {
            toast({
                title: 'Lỗi',
                description: 'Không xác định được tài khoản hiện tại.',
                variant: 'destructive',
            });
            return;
        }

        setIsFetching(true);
        try {
            const user = await userService.getUser(userId);
            setCurrentUser(user);
            setIsModalOpen(true);
        } catch {
            toast({
                title: 'Không thể tải thông tin',
                description: 'Vui lòng thử lại sau.',
                variant: 'destructive',
            });
        } finally {
            setIsFetching(false);
        }
    };

    return (
        <>
            <header className="border-b bg-white">
                <div className="flex h-16 items-center px-6 justify-between">
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-bold text-primary">
                            Phân Tích Bán Hàng
                        </h1>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="rounded-full">
                                <User className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={handleOpenEditModal}
                                disabled={isFetching}
                                className="cursor-pointer"
                            >
                                <UserCog className="mr-2 h-4 w-4" />
                                {isFetching ? 'Đang tải...' : 'Chỉnh sửa thông tin'}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={logout} className="text-red-600 cursor-pointer">
                                <LogOut className="mr-2 h-4 w-4" />
                                Đăng xuất
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            {/* Modal chỉnh sửa thông tin người dùng */}
            <UserEditModal
                user={currentUser}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => {/* no-op: refresh nếu cần */ }}
            />
        </>
    );
};
