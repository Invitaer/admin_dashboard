export interface User {
  id: string;
  email: string;
  name: string;
}

/**
 * No token here on purpose: it never leaves the httpOnly cookie, so nothing in
 * this app — or in an XSS running inside it — can read the credential.
 */
export interface AuthResponse {
  user: User;
}

export interface Event {
  id: string;
  name: string;
  slug: string;
  date: string;
  eventType: string;
  // Invitation design for the event type; null when the type has no designs.
  design?: string | null;
  userId: string;
  createdAt: string;
  users?: { id: string; name: string; email: string }[];
}

export interface CreateEventDto {
  name: string;
  slug: string;
  date: string;
  eventType: string;
  design?: string;
  userIds?: string[];
}

// Designs available per event type, as served by GET /admin/events/designs.
// The first design of each type is its default.
export type DesignCatalog = Record<string, string[]>;

export interface UpdateEventDto {
  name?: string;
  slug?: string;
  date?: string;
  eventType?: string;
  design?: string;
  userIds?: string[];
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  tableId: string | null;
  rsvpStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  rsvpMessage: string | null;
  invitationSent: boolean;
  eventId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuestDto {
  name: string;
  phone: string;
  email?: string;
  tableId?: string;
}

export enum UserRole {
  ADMIN = "ADMIN",
  USER = "USER",
  SUPER_ADMIN = "SUPER_ADMIN",
}

export interface UpdateGuestDto {
  name?: string;
  phone?: string;
  email?: string;
  tableId?: string;
  invitationSent?: boolean;
}

export enum BotType {
  TELEGRAM = 'telegram',
  WHATSAPP = 'whatsapp',
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  botType: BotType;
  createdAt: string;
}

export interface CreateAdminUserDto {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  botType?: BotType;
}

export interface UpdateAdminUserDto {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
  botType?: BotType;
}

export interface ApiError {
  message: string;
  statusCode?: number;
}
