import { logout } from './auth';
import type {
  AdminUser,
  AuthResponse,
  CreateAdminUserDto,
  CreateEventDto,
  CreateGuestDto,
  DesignCatalog,
  Event,
  Guest,
  UpdateAdminUserDto,
  UpdateEventDto,
  UpdateGuestDto,
  User,
} from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

interface RequestOptions extends RequestInit {
  /**
   * Whether a 401 means "the session expired" (default) or simply "not signed
   * in". Probes that RUN on unauthenticated routes must opt out: ending the
   * session there redirects to /login, which remounts the caller, which probes
   * again — an infinite reload loop.
   */
  endSessionOn401?: boolean;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  // Destructured so it never reaches fetch as a bogus init field.
  const { endSessionOn401 = true, ...init } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(init.headers ?? {}),
  };

  // The session is an httpOnly cookie, so JS can no longer read the JWT to
  // build an Authorization header — the browser attaches it instead, and only
  // when `credentials` says so. This also requires the API to answer with an
  // explicit CORS origin: a wildcard is invalid alongside credentials.
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    if (res.status === 401) {
      // Probes that opted out get the 401 as an ANSWER — "nobody is signed in"
      // — rather than as an expiry.
      if (!endSessionOn401) return undefined as T;

      // A 401 on an authenticated request means the session is stale/invalid:
      // clear it and redirect to /login instead of leaving the UI stuck on an
      // empty list. Auth endpoints (e.g. a failed login) are excluded so their
      // error surfaces on the form rather than triggering a logout redirect.
      if (!endpoint.startsWith('/auth/')) {
        logout();
        throw new Error('Session expired');
      }
    }

    let message = `Error ${res.status}`;
    try {
      const body = await res.json();
      message = body.message ?? message;
    } catch {
      // ignore
    }
    const err = new Error(message) as Error & { status: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function initiateOAuth(provider: 'google' | 'facebook'): void {
  window.location.href = `${API_URL}/auth/${provider}`;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),

  /**
   * Identity of the current session — the client can no longer decode the JWT.
   * Resolves undefined when nobody is signed in; a 401 here is an ANSWER, not
   * an expiry, because this runs on /login too.
   */
  me: () => request<User>('/auth/admin/me', { endSessionOn401: false }),

  /** Clearing an httpOnly cookie is only possible server-side. */
  logout: () => request<{ success: boolean }>('/auth/admin/logout', { method: 'POST' }),
};

export const eventsApi = {
  findAll: () => request<Event[]>('/admin/events'),

  findOne: (id: string) => request<Event>(`/admin/events/${id}`),

  findDesigns: () => request<DesignCatalog>('/admin/events/designs'),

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
