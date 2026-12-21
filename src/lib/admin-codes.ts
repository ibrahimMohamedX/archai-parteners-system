import { one, q } from './db';
import { uniqueCode } from './codes';

/** Every admin gets a referral code of their own, made the first time it is needed. */
export async function ensureAdminCode(userId: string, name: string): Promise<string> {
  const row = await one<{ code: string | null }>('select code from users where id = $1', [userId]);
  if (row?.code) return row.code;
  // An admin code lives in the same namespace as partner codes, and the public
  // page checks partners first, so it must not collide with a partner's code.
  let code = await uniqueCode(name);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const clash = await one<{ id: string }>('select id from users where lower(code) = lower($1)', [code]);
    if (!clash) break;
    code = await uniqueCode(name);
  }
  await q('update users set code = $1 where id = $2', [code, userId]);
  return code;
}

export async function adminByCode(code: string) {
  return one<{ id: string; name: string; phone: string | null; code: string }>(
    "select id, name, phone, code from users where lower(code) = lower($1) and role = 'admin' and active = true",
    [code]
  );
}

export async function listAdmins() {
  return q<{ id: string; name: string; email: string; code: string | null; phone: string | null; leads: number }>(
    `select u.id, u.name, u.email, u.code, u.phone,
            (select count(*)::int from leads l where l.admin_id = u.id) as leads
       from users u where u.role = 'admin' order by u.created_at asc`
  );
}
