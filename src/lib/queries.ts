import { q, one } from './db';
import type { Lead, LeadStatus, Partner } from './types';

export type PartnerWithStats = Partner & {
  leads_count: number;
  won_count: number;
  has_login: boolean;
  login_email: string | null;
};

export type Stats = { total: number; fresh: number; won: number; week: number; embedded: number; software: number; working: number; deals: number };

export async function getPartnerByCode(code: string): Promise<Partner | null> {
  return one<Partner>('select * from partners where lower(code) = lower($1) and active = true', [code]);
}

export async function getPartnerById(id: string): Promise<Partner | null> {
  return one<Partner>('select * from partners where id = $1', [id]);
}

const PARTNER_SELECT = `select p.*,
            coalesce(l.leads_count, 0)::int as leads_count,
            coalesce(l.won_count, 0)::int as won_count,
            (u.email is not null) as has_login,
            u.email as login_email
       from partners p
       left join (
         select partner_id,
                count(*)::int as leads_count,
                count(*) filter (where status = 'won')::int as won_count
           from leads group by partner_id
       ) l on l.partner_id = p.id
       left join (
         select distinct on (partner_id) partner_id, email
           from users where partner_id is not null
          order by partner_id, created_at
       ) u on u.partner_id = p.id`;

export async function listPartners(): Promise<PartnerWithStats[]> {
  return q<PartnerWithStats>(`${PARTNER_SELECT} order by p.created_at desc`);
}

export function partnerSearchClause(search?: string | null): { clause: string; params: any[] } {
  const term = (search || '').trim();
  if (!term) return { clause: '', params: [] };
  return {
    clause: 'where (p.name ilike $1 or p.phone ilike $1 or p.code ilike $1 or coalesce(p.email, \'\') ilike $1)',
    params: [`%${term}%`],
  };
}

export async function countPartners(search?: string | null): Promise<number> {
  const { clause, params } = partnerSearchClause(search);
  const row = await one<{ count: number }>(`select count(*)::int as count from partners p ${clause}`, params);
  return row?.count ?? 0;
}

export async function listPartnersPage(
  page: number,
  perPage = 24,
  search?: string | null
): Promise<{ rows: PartnerWithStats[]; total: number }> {
  const offset = Math.max(0, (page - 1) * perPage);
  const { clause, params } = partnerSearchClause(search);
  const [rows, total] = await Promise.all([
    q<PartnerWithStats>(`${PARTNER_SELECT} ${clause} order by p.created_at desc limit ${perPage} offset ${offset}`, params),
    countPartners(search),
  ]);
  return { rows, total };
}

export async function getPartnerWithStats(id: string): Promise<PartnerWithStats | null> {
  return one<PartnerWithStats>(`${PARTNER_SELECT} where p.id = $1`, [id]);
}

export async function findPartnerUserByPhone(tail: string): Promise<{ id: string; password_hash: string; active: boolean } | null> {
  return one<{ id: string; password_hash: string; active: boolean }>(
    "select u.id, u.password_hash, u.active from users u join partners p on p.id = u.partner_id where u.role = 'partner' and right(regexp_replace(p.phone, '[^0-9]', '', 'g'), 9) = $1 order by u.created_at asc limit 1",
    [tail]
  );
}

export async function findPartnerUserByCode(code: string): Promise<{ id: string; password_hash: string; active: boolean } | null> {
  return one<{ id: string; password_hash: string; active: boolean }>(
    "select u.id, u.password_hash, u.active from users u join partners p on p.id = u.partner_id where u.role = 'partner' and lower(p.code) = $1 order by u.created_at asc limit 1",
    [code.trim().toLowerCase()]
  );
}

export async function countAdmins(): Promise<number> {
  const row = await one<{ count: number }>("select count(*)::int as count from users where role = 'admin'");
  return row?.count ?? 0;
}

export async function countRows(table: 'partners' | 'leads' | 'users'): Promise<number> {
  const row = await one<{ count: number }>(`select count(*)::int as count from ${table}`);
  return row?.count ?? 0;
}

function leadFilters(options: {
  partnerId?: string | null;
  status?: string | null;
  search?: string | null;
  track?: string | null;
  excludeAdmin?: boolean;
}) {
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
  // Admin leads have their own section, so the main list leaves them out.
  if (options.excludeAdmin) where.push('l.admin_id is null');
  if (options.track && options.track !== 'all') {
    if (options.track === 'none') where.push("(l.track is null or l.track = '')");
    else {
      params.push(options.track);
      where.push(`l.track = $${params.length}`);
    }
  }
  if (options.search) {
    params.push(`%${options.search.trim()}%`);
    where.push(`(l.name ilike $${params.length} or l.phone ilike $${params.length} or l.description ilike $${params.length})`);
  }

  return { clause: where.length ? `where ${where.join(' and ')}` : '', params };
}

export async function listLeads(options: {
  partnerId?: string | null;
  status?: string | null;
  search?: string | null;
  excludeAdmin?: boolean;
  track?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<Lead[]> {
  const { clause, params } = leadFilters(options);
  const limit = Math.min(Math.max(options.limit ?? 25, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);

  return q<Lead>(
    `select l.id, l.partner_id, p.name as partner_name, p.code as partner_code,
            l.admin_id, a.name as admin_name, l.track,
            l.name, l.phone, l.description, l.status, l.created_at,
            (select count(*) from leads d where d.phone = l.phone) > 1 as duplicate
       from leads l
       left join partners p on p.id = l.partner_id
       left join users a on a.id = l.admin_id
       ${clause}
      order by l.created_at desc
      limit ${limit} offset ${offset}`,
    params
  );
}

export async function countLeads(options: {
  partnerId?: string | null;
  status?: string | null;
  search?: string | null;
  excludeAdmin?: boolean;
  track?: string | null;
} = {}): Promise<number> {
  const { clause, params } = leadFilters(options);
  const row = await one<{ count: number }>(
    `select count(*)::int as count from leads l ${clause}`,
    params
  );
  return row?.count ?? 0;
}

/** How many leads sit in each path, for the filter row and the stat strip. */
export async function countLeadsByTrack(options: { partnerId?: string | null; excludeAdmin?: boolean } = {}) {
  const params: any[] = [];
  const where: string[] = [];
  if (options.partnerId) {
    params.push(options.partnerId);
    where.push(`partner_id = $${params.length}`);
  }
  if (options.excludeAdmin) where.push('admin_id is null');
  const row = await one<{ embedded: number; software: number; none: number; total: number }>(
    `select count(*) filter (where track = 'embedded')::int as embedded,
            count(*) filter (where track = 'software')::int as software,
            count(*) filter (where track is null or track = '')::int as none,
            count(*)::int as total
       from leads ${where.length ? `where ${where.join(' and ')}` : ''}`,
    params
  );
  return row ?? { embedded: 0, software: 0, none: 0, total: 0 };
}

export async function getStats(partnerId?: string | null): Promise<Stats> {
  const params: any[] = [];
  const filter = partnerId ? 'where partner_id = $1' : '';
  if (partnerId) params.push(partnerId);

  const [row, deals] = await Promise.all([
    one<{ total: number; fresh: number; won: number; week: number; embedded: number; software: number; working: number }>(
      `select count(*)::int as total,
              count(*) filter (where status = 'new')::int as fresh,
              count(*) filter (where status = 'won')::int as won,
              count(*) filter (where created_at > now() - interval '7 days')::int as week,
              count(*) filter (where track = 'embedded')::int as embedded,
              count(*) filter (where track = 'software')::int as software,
              count(*) filter (where status in ('contacted','qualified'))::int as working
         from leads ${filter}`,
      params
    ),
    one<{ deals: number }>(
      `select count(*)::int as deals from projects where status = 'won' ${partnerId ? 'and partner_id = $1' : ''}`,
      partnerId ? [partnerId] : []
    ),
  ]);

  const base = row ?? { total: 0, fresh: 0, won: 0, week: 0, embedded: 0, software: 0, working: 0 };
  // "Won" is leads that reached اتفقنا, so it can never be larger than the leads
  // on the same screen; closed deals are reported separately.
  return { ...base, deals: deals?.deals ?? 0 };
}

export async function topPartners(limit = 5): Promise<PartnerWithStats[]> {
  return q<PartnerWithStats>(
    `${PARTNER_SELECT} order by coalesce(l.leads_count, 0) desc, p.created_at desc limit ${Math.min(limit, 20)}`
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

export async function listUsers(role: 'admin' | 'partner', search?: string | null): Promise<TeamMember[]> {
  const term = (search || '').trim();
  if (!term) {
    return q<TeamMember>(
      'select id, name, email, role, active, created_at from users where role = $1 order by created_at asc',
      [role]
    );
  }
  return q<TeamMember>(
    'select id, name, email, role, active, created_at from users where role = $1 and (name ilike $2 or email ilike $2) order by created_at asc',
    [role, `%${term}%`]
  );
}

export async function countUsers(): Promise<number> {
  const row = await one<{ count: number }>('select count(*)::int as count from users');
  return row?.count ?? 0;
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  await q('update leads set status = $1 where id = $2', [status, id]);
}
