// ─── TypeScript Types for ProverClean ────────────────────────────────────────

export type UserRole = 'admin' | 'client';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id: number;
  name: string;
  description: string;
  short_desc?: string | null;
  price_range?: string;
  icon?: string;
  image_url?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export type RequestStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface ServiceRequest {
  id: number;
  client_id?: string | null;
  client_name: string;
  client_email: string;
  client_phone: string;
  service_id?: number | null;
  service_name: string;
  address: string;
  municipality?: string | null;
  preferred_date: string;
  preferred_time?: string | null;
  description?: string | null;
  status: RequestStatus;
  admin_notes?: string | null;
  created_at?: string;
  updated_at?: string;
  // join
  svc_name?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  error?: string;
  message?: string;
  data?: T;
}

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  in_progress: 'En Progreso',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

export const STATUS_COLORS: Record<RequestStatus, string> = {
  pending: '#fbbf24',
  confirmed: '#3b82f6',
  in_progress: '#a855f7',
  completed: '#6CB33F',
  cancelled: '#ef4444',
};
