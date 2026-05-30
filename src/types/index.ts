export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  tableId: string | null;
  attendanceConfirmed: boolean;
  invitationSent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuestDto {
  name: string;
  phone: string;
  email?: string;
  tableId?: string;
}

export interface UpdateGuestDto {
  name?: string;
  phone?: string;
  email?: string;
  tableId?: string;
  invitationSent?: boolean;
}

export interface ApiError {
  message: string;
  statusCode?: number;
}
