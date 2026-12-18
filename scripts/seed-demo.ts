/**
 * Local preview data only. Never run this against a production database.
 */
import { hashPassword } from '../src/lib/auth';
import { one, q } from '../src/lib/db';
import { uniqueCode } from '../src/lib/codes';

const partners = [
  { name: 'أحمد سيد', phone: '01012345678', email: 'ahmed@archai.local' },
  { name: 'مريم علي', phone: '01123456789', email: 'mariam@archai.local' },
  { name: 'يوسف حسن', phone: '01234567890', email: null },
  { name: 'سلمى إبراهيم', phone: '01098765432', email: null },
];

const leads = [
  { partner: 0, name: 'محمد أحمد', phone: '01011112222', desc: 'محتاج سيستم كاشير لمحل ملابس', status: 'new', days: 0 },
  { partner: 1, name: 'نور الدين', phone: '01022223333', desc: 'مشروع تخرج Arduino — نظام ري ذكي', status: 'contacted', days: 1 },
  { partner: 0, name: 'هبة مصطفى', phone: '01033334444', desc: 'موقع لمحل حلويات + أونلاين أوردر', status: 'won', days: 2 },
  { partner: 2, name: 'كريم فتحي', phone: '01044445555', desc: 'تطبيق موبايل لمدرسين خصوصي', status: 'qualified', days: 3 },
  { partner: 3, name: 'أميرة سالم', phone: '01055556666', desc: '', status: 'new', days: 3 },
  { partner: 1, name: 'مصطفى جمال', phone: '01066667777', desc: 'نظام ERP لشركة تصدير', status: 'contacted', days: 4 },
  { partner: 0, name: 'دينا خالد', phone: '01077778888', desc: 'موشن جرافيك لإعلان', status: 'lost', days: 5 },
  { partner: 2, name: 'عمر شريف', phone: '01088889999', desc: 'ESP32 لوحة تحكم مصنع صغير', status: 'won', days: 6 },
  { partner: 3, name: 'سارة منير', phone: '01099990000', desc: 'موقع شخصي + بورتفوليو', status: 'new', days: 7 },
  { partner: 1, name: 'أحمد عادل', phone: '01012340000', desc: 'سيستم حسابات لمخبز', status: 'contacted', days: 9 },
  { partner: 2, name: 'منة الله', phone: '01023450000', desc: 'تطبيق توصيل', status: 'new', days: 11 },
  { partner: 0, name: 'حسام الدين', phone: '01034560000', desc: 'كاشير ومخزون لسوبر ماركت', status: 'won', days: 14 },
];

async function main() {
  if ((process.env.DATABASE_URL || '').includes('neon') || process.env.NODE_ENV === 'production') {
    if (process.env.FORCE !== '1') {
      console.error('Refusing to seed. Set FORCE=1 if this is really a local database.');
      process.exit(1);
    }
  }

  const admin = await one<{ id: string }>('select id from users where role = $1 limit 1', ['admin']);
  if (!admin) {
    await one('insert into users (email, password_hash, name, role) values ($1, $2, $3, $4) returning id', [
      'admin@archai.local',
      hashPassword('archai1234'),
      'إبراهيم محمد',
      'admin',
    ]);
    console.log('Admin created: admin@archai.local / archai1234');
  }

  const ids: string[] = [];
  for (const partner of partners) {
    const existing = await one<{ id: string }>('select id from partners where name = $1', [partner.name]);
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    const code = await uniqueCode(partner.name);
    const created = await one<{ id: string }>(
      'insert into partners (name, phone, email, code) values ($1, $2, $3, $4) returning id',
      [partner.name, partner.phone, partner.email, code]
    );
    ids.push(created!.id);
    if (partner.email) {
      const user = await one<{ id: string }>('select id from users where lower(email) = $1', [partner.email]);
      if (!user) {
        await one('insert into users (email, password_hash, name, role, partner_id) values ($1, $2, $3, $4, $5) returning id', [
          partner.email,
          hashPassword('archai1234'),
          partner.name,
          'partner',
          created!.id,
        ]);
      }
    }
  }

  const count = await one<{ count: number }>('select count(*)::int as count from leads');
  if ((count?.count ?? 0) === 0) {
    for (const lead of leads) {
      await q(
        `insert into leads (partner_id, name, phone, description, status, created_at)
         values ($1, $2, $3, $4, $5, now() - ($6 || ' days')::interval)`,
        [ids[lead.partner], lead.name, lead.phone, lead.desc, lead.status, String(lead.days)]
      );
    }
    console.log(`Inserted ${leads.length} demo leads.`);
  }

  console.log('Demo data ready.');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
