from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import RegisterSerializer, UserSerializer, UserUpdateSerializer


# ─── Auth ─────────────────────────────────────────────────────────────────────

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer


# ─── User Management ──────────────────────────────────────────────────────────

class UserListView(APIView):
    """
    GET /api/auth/users/
    Trả về danh sách tất cả người dùng.
    Chỉ Admin (is_staff=True) mới có quyền truy cập.
    """
    permission_classes = (IsAuthenticated,)

    def get(self, request: Request) -> Response:
        if not request.user.is_staff:
            return Response(
                {"detail": "Bạn không có quyền xem danh sách người dùng."},
                status=status.HTTP_403_FORBIDDEN,
            )
        users = User.objects.all().order_by('date_joined')
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)


class UserDetailView(APIView):
    """
    GET  /api/auth/users/<pk>/   — Lấy thông tin user.
    PUT  /api/auth/users/<pk>/   — Cập nhật thông tin user.

    Permission rules:
      - Chưa đăng nhập         → 401 Unauthorized
      - User thường sửa người khác  → 403 Forbidden
      - User sửa chính mình    → 200 OK
      - Admin sửa bất kỳ ai    → 200 OK
    """
    permission_classes = (IsAuthenticated,)

    def _get_user_or_403(self, pk: int, request: Request) -> tuple[User | None, Response | None]:
        """Trả về (user, None) nếu hợp lệ, hoặc (None, error_response) nếu không."""
        target_user = get_object_or_404(User, pk=pk)
        if request.user.pk != target_user.pk and not request.user.is_staff:
            return None, Response(
                {"detail": "Bạn không có quyền thực hiện thao tác này."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return target_user, None

    def get(self, request: Request, pk: int) -> Response:
        target_user, error = self._get_user_or_403(pk, request)
        if error:
            return error
        serializer = UserSerializer(target_user)
        return Response(serializer.data)

    def put(self, request: Request, pk: int) -> Response:
        target_user, error = self._get_user_or_403(pk, request)
        if error:
            return error

        serializer = UserUpdateSerializer(
            instance=target_user,
            data=request.data,
            partial=True,          # Cho phép cập nhật từng phần
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        updated_user = serializer.save()
        return Response(
            UserSerializer(updated_user).data,
            status=status.HTTP_200_OK,
        )