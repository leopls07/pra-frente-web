import axios from 'axios';
import type { Corrida, Abastecimento, Meta, PaginatedResponse, ResumoResponse, DetalhadoResponse } from '../types';

const JWT_KEY = 'pf_web_jwt';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://pra-frente-production.up.railway.app',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(JWT_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(JWT_KEY);
      localStorage.removeItem('pf-web-auth');
      globalThis.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export function setToken(token: string) {
  localStorage.setItem(JWT_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(JWT_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(JWT_KEY);
}

/* ---- Auth ---- */
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ jwt: string; user: { name: string; email: string } }>('/auth/login', { email, password }),

  register: (email: string, name: string, password: string) =>
    api.post<{ message: string }>('/auth/register', { email, name, password }),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/auth/esqueceu-senha', { email }),

  changePassword: (senhaAtual: string, novaSenha: string) =>
    api.post<{ message: string }>('/auth/alterar-senha', { senhaAtual, novaSenha }),
};

/* ---- Corridas ---- */
export const corridasApi = {
  list: (params?: { inicio?: string; fim?: string; page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Corrida> | Corrida[]>('/corridas', { params }),

  listAll: (params?: { inicio?: string; fim?: string }) =>
    api.get<Corrida[]>('/corridas', { params }),

  create: (data: { valor: number; formaPagamento: string; data: string; observacao?: string }) =>
    api.post<Corrida>('/corridas', data),

  update: (id: string, data: Partial<{ valor: number; formaPagamento: string; data: string; observacao?: string }>) =>
    api.put<Corrida>(`/corridas/${id}`, data),

  delete: (id: string) =>
    api.delete(`/corridas/${id}`),
};

/* ---- Abastecimentos ---- */
export const abastecimentosApi = {
  list: (params?: { inicio?: string; fim?: string; page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Abastecimento> | Abastecimento[]>('/abastecimentos', { params }),

  listAll: (params?: { inicio?: string; fim?: string }) =>
    api.get<Abastecimento[]>('/abastecimentos', { params }),

  create: (data: { valor: number; tipoCombustivel: string; data: string }) =>
    api.post<Abastecimento>('/abastecimentos', data),

  update: (id: string, data: Partial<{ valor: number; tipoCombustivel: string; data: string }>) =>
    api.put<Abastecimento>(`/abastecimentos/${id}`, data),

  delete: (id: string) =>
    api.delete(`/abastecimentos/${id}`),
};

/* ---- Relatorios ---- */
export const relatoriosApi = {
  resumo: () =>
    api.get<ResumoResponse>('/relatorios/resumo'),

  detalhado: (params?: { inicio?: string; fim?: string; periodo?: string }) =>
    api.get<DetalhadoResponse>('/relatorios/detalhado', { params }),
};

/* ---- Metas ---- */
export const metasApi = {
  get: () =>
    api.get<Meta>('/metas'),

  save: (data: Partial<Meta>) =>
    api.post<Meta>('/metas', data),
};
