import { getToken, logout } from './auth';
import type {
  AdminUser,
  AuthResponse,
  CreateAdminUserDto,
  CreateEventDto,
  CreateGuestDto,
  Event,
  Guest,
  UpdateAdminUserDto,
  UpdateEventDto,
  UpdateGuestDto,
  User,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (!res.ok) {
    // A 401 on an authenticated request means the session is stale/invalid:
    // clear it and redirect to /login instead of leaving the UI stuck on an
    // empty list. Auth endpoints (e.g. a failed login) are excluded so their
    // error surfaces on the form rather than triggering a logout redirect.
    if (res.status === 401 && !endpoint.startsWith('/auth/')) {
      logout();
      throw new Error('Session expired');
    }

    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      message = body.message ?? message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function initiateOAuth(provider: 'google' | 'facebook'): void {
  window.location.href = `${API_URL}/auth/${provider}`;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),
};

export const eventsApi = {
  findAll: () => request<Event[]>('/admin/events'),

  findOne: (id: string) => request<Event>(`/admin/events/${id}`),

  create: (data: CreateEventDto) =>
    request<Event>('/admin/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: UpdateEventDto) =>
    request<Event>(`/admin/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<void>(`/admin/events/${id}`, { method: 'DELETE' }),
};

export const usersApi = {
  findAll: (params?: { search?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.page != null) qs.set('page', String(params.page));
    if (params?.limit != null) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ data: AdminUser[]; total: number }>(`/admin/users${query}`);
  },

  findOne: (id: string) => request<AdminUser>(`/admin/users/${id}`),

  create: (dto: CreateAdminUserDto) =>
    request<AdminUser>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  update: (id: string, dto: UpdateAdminUserDto) =>
    request<AdminUser>(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  remove: (id: string) =>
    request<void>(`/admin/users/${id}`, { method: 'DELETE' }),
};

export const guestsApi = {
  findAll: (eventId: string) =>
    request<Guest[]>(`/admin/events/${eventId}/guests`),

  findOne: (eventId: string, id: string) =>
    request<Guest>(`/admin/events/${eventId}/guests/${id}`),

  create: (eventId: string, data: CreateGuestDto) =>
    request<Guest>(`/admin/events/${eventId}/guests`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (eventId: string, id: string, data: UpdateGuestDto) =>
    request<Guest>(`/admin/events/${eventId}/guests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  remove: (eventId: string, id: string) =>
    request<void>(`/admin/events/${eventId}/guests/${id}`, { method: 'DELETE' }),
};
