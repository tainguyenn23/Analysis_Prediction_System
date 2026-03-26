/* eslint-disable @typescript-eslint/no-explicit-any */
import { jwtDecode } from 'jwt-decode';

const TOKEN_KEY = 'sa_access_token';

export const storage = {
  getToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token: string): void => {
    localStorage.setItem(TOKEN_KEY, token);
  },

  clearToken: (): void => {
    localStorage.removeItem(TOKEN_KEY);
  },

  hasToken: (): boolean => {
    return !!localStorage.getItem(TOKEN_KEY);
  },

  // Decode JWT payload để lấy user_id của người dùng hiện tại
  getUserId: (): number | null => {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? Number(jwtDecode<any>(token)?.user_id) || null : null;
  },
};
