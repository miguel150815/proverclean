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
  client_id?: number | null;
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

// ─── Financial Module Types ───────────────────────────────────────────────────

export interface ExchangeRate {
  id: number;
  rate_usd_bs: number;
  updated_at: string;
  updated_by?: number | null;
  /** Joined field from users table */
  admin_name?: string | null;
}

export interface InvoiceItem {
  name: string;
  qty: number;
  unit_price_usd: number;
  total_usd: number;
}

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'cancelled';

export interface Invoice {
  id: number;
  invoice_number: string;
  request_id?: number | null;
  client_id?: number | null;
  client_name: string;
  client_email: string;
  client_phone?: string | null;
  client_address?: string | null;
  items: InvoiceItem[];
  subtotal_usd: number;
  tax_rate: number;
  tax_amount_usd: number;
  total_usd: number;
  exchange_rate: number;
  total_bs: number;
  status: InvoiceStatus;
  notes?: string | null;
  issued_at: string;
  created_at: string;
  updated_at: string;
  created_by?: number | null;
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Borrador',
  issued: 'Emitida',
  paid: 'Pagada',
  cancelled: 'Cancelada',
};

export const INVOICE_STATUS_COLORS: Record<InvoiceStatus, string> = {
  draft: '#94a3b8',
  issued: '#3b82f6',
  paid: '#6CB33F',
  cancelled: '#ef4444',
};

// ─── Audit Module Types ──────────────────────────────────────────────────────

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'login'
  | 'logout'
  | 'login_failed';

export type AuditEntity =
  | 'service'
  | 'request'
  | 'invoice'
  | 'admin'
  | 'exchange_rate'
  | 'session';

export interface AuditLog {
  id: number;
  admin_id?: number | null;
  admin_name: string;
  admin_email?: string | null;
  action: AuditAction;
  entity: AuditEntity;
  entity_id?: string | null;
  description: string;
  metadata?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: 'Creó',
  update: 'Actualizó',
  delete: 'Eliminó',
  login: 'Inició sesión',
  logout: 'Cerró sesión',
  login_failed: 'Acceso fallido',
};

export const AUDIT_ENTITY_LABELS: Record<AuditEntity, string> = {
  service: 'Servicio',
  request: 'Solicitud',
  invoice: 'Factura',
  admin: 'Administrador',
  exchange_rate: 'Tasa de cambio',
  session: 'Sesión',
};
