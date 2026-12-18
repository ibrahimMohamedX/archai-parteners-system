import { q, one } from './db';
import type { Lead, LeadStatus, Partner } from './types';

export type PartnerWithStats = Partner & {
  leads_count: number;
  won_count: number;
  has_login: boolean;
};

export type Stats = { total: number; fresh: number; won: number; week: number };

export async function getPartnerByCode(code: string): Promise<Partner | null> {
  return one<Partner>('select * from partners where lower(code) = lower($1) and active = true', [code]);
}

export async function getPartnerById(id: string): Promise<Partner | null> {
  return one<Partner>('select * from partners where id = $1', [id]);
}

export async function listPartners(): Promise<PartnerWithStats[]> {
  return q<PartnerWithStats>(
    `select p.*,
            (select count(*) from leads l where l.partner_id = p.id)::int as leads_count,
            (select count(*) from leads l where l.partner_id = p.id and l.status = 'won')::int as won_count,
            exists(select 1 from users u where u.partner_id = p.id) as has_login
       from partners p
      order by p.created_at desc`
  );
}

export async function listLeads(options: {
  partnerId?: string | null;
  status?: string | null;
  search?: string | null;
  limit?: number;
} = {}): Promise<Lead[]> {
  const where: string[] = [];
  const params: any[] = [];

  if (options.partnerId) {
    params.push(options.partnerId);
    where.push(`l.partner_id = $${params.length}`);
  }
  if (options.status && options.status !== 'all') {
    params.push(options.status);
    where.push(`l.status = $${params.length}`);
  }
  if (options.search) {
    params.push(`%${options.search.trim()}%`);
    where.push(`(l.name ilike $${params.length} or l.phone ilike $${params.length})`);
  }

  const limit = options.limit && options.limit > 0 ? `limit ${Math.min(options.limit, 500)}` : '';
  const clause = where.length ? `where ${where.join(' and ')}` : '';

  return q<Lead>(
    `select l.id, l.partner_id, p.name as partner_name, p.code as partner_code,
            l.name, l.phone, l.description, l.status, l.created_at,
            (select count(*) from leads d where d.phone = l.phone) > 1 as duplicate
       from leads l
       join partners p on p.id = l.partner_id
       ${clause}
      order by l.created_at desc
      ${limit}`,
    params
  );
}

export async function getStats(partnerId?: string | null): Promise<Stats> {
  const params: any[] = [];
  const filter = partnerId ? 'where partner_id = $1' : '';
  if (partnerId) params.push(partnerId);

  const row = await one<{ total: number; fresh: number; won: number; week: number }>(
    `select count(*)::int as total,
            count(*) filter (where status = 'new')::int as fresh,
            count(*) filter (where status = 'won')::int as won,
            count(*) filter (where created_at > now() - interval '7 days')::int as week
       from leads ${filter}`,
    params
  );

  return row ?? { total: 0, fresh: 0, won: 0, week: 0 };
}

export async function topPartners(limit = 5): Promise<PartnerWithStats[]> {
  return q<PartnerWithStats>(
    `select p.*,
            (select count(*) from leads l where l.partner_id = p.id)::int as leads_count,
            (select count(*) from leads l where l.partner_id = p.id and l.status = 'won')::int as won_count,
            exists(select 1 from users u where u.partner_id = p.id) as has_login
       from partners p
      order by leads_count desc, p.created_at desc
      limit ${Math.min(limit, 20)}`
  );
}

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'partner';
  active: boolean;
  created_at: string;
};

export async function listUsers(role: 'admin' | 'partner'): Promise<TeamMember[]> {
  return q<TeamMember>(
    'select id, name, email, role, active, created_at from users where role = $1 order by created_at asc',
    [role]
  );
}

export async function countUsers(): Promise<number> {
  const row = await one<{ count: number }>('select count(*)::int as count from users');
  return row?.count ?? 0;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  await q('update leads set status = $1 where id = $2', [status, id]);
}
