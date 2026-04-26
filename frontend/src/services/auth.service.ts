// src/services/auth.service.ts
import api from './api.service';

export interface User {
  id: number;
  email: string;
  name?: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface RegisterDTO {
  email: string;
  password: string;
  name?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

const authService = {
  async register(data: RegisterDTO): Promise<AuthResponse> {
    const res = await api.post<{ data: AuthResponse }>('/auth/register', data);
    return res.data.data;
  },

  async login(data: LoginDTO): Promise<AuthResponse> {
    const res = await api.post<{ data: AuthResponse }>('/auth/login', data);
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await api.get<{ data: User }>('/auth/me');
    return res.data.data;
  },

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

export default authService;
