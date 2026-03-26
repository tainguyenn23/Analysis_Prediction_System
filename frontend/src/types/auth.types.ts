export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  password2: string;
  first_name?: string;
  last_name?: string;
}

export interface TokenResponse {
  access: string;
}

// ─── User profile (read) ─────────────────────────────────────────────────────
export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  date_joined: string; // ISO 8601
}

// ─── User update payload (write) ─────────────────────────────────────────────
export interface UserUpdateRequest {
  email?: string;
  first_name?: string;
  last_name?: string;
}