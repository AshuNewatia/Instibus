export type AdminResource = 'buses' | 'drivers' | 'routes' | 'trips' | 'bookings' |
<<<<<<< Updated upstream
  'payments' | 'cancellations' | 'requests' | 'waitlist' | 'passengers' | 'stops' | 'stopOrder';
=======
  'payments' | 'requests' | 'waitlist' | 'passengers' | 'stops' | 'stopOrder' | 'transactionLogs';
>>>>>>> Stashed changes
export type AdminRow = Record<string, unknown>;
export interface AdminPageData { rows: AdminRow[]; hasMore: boolean }
export interface AdminIdentity { user_id: number; user_name: string; email: string }
export interface AdminField {
  label: string;
  type: 'text' | 'number' | 'time' | 'select';
  min?: number;
  max?: number;
  maxLength?: number;
  step?: string;
  options?: readonly string[];
}
export interface AdminSection {
  label: string;
  id: string;
  fields?: Record<string, AdminField>;
}
