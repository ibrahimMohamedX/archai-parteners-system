export type Role = 'admin' | 'partner';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'won' | 'lost';

export const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'qualified', 'won', 'lost'];

export type Partner = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  facebook?: string | null;
  code: string;
  active: boolean;
  created_at: string;
};

export type Lead = {
  id: string;
  partner_id: string;
  partner_name?: string;
  partner_code?: string;
  name: string;
  phone: string;
  description: string;
  status: LeadStatus;
  created_at: string;
  duplicate?: boolean;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  partnerId: string | null;
};

export type ActionResult = { ok: boolean; error?: string; message?: string };
