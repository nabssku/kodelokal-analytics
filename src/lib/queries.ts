import { safeQuery } from "./db";
import { demoClients, demoOverview, demoSites, demoSnapshot } from "./demo";
import type { ClientRow, DailyPoint, EventRow, Metric, Overview, SiteRow } from "./types";

export type RangeDays = 7 | 30 | 90;

export const RANGE_OPTIONS: RangeDays[] = [7, 30, 90];

export function parseRange(value?: string | string[]): RangeDays {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  return n === 7 || n === 90 ? n : 30;
}

function windowClause(days: RangeDays) {
  return `created_at >= current_date - interval '${days - 1} days'`;
}

export async function getOverview(range: RangeDays = 30): Promise<Overview> {
  const win = windowClause(range);
  const base = await safeQuery<{ visits: string; prev: string; sessions: string; leads: string; deals: string }>(`
    select
      count(*) filter (where event_type = 'page_view' and ${win})::text as visits,
      count(*) filter (
        where event_type = 'page_view'
          and created_at >= current_date - interval '${range * 2 - 1} days'
          and created_at < current_date - interval '${range - 1} days'
      )::text as prev,
      count(distinct session_id) filter (where ${win})::text as sessions,
      count(*) filter (where event_type = 'contact' and ${win})::text as leads,
      count(*) filter (where event_type = 'deal' and ${win})::text as deals
    from events
    where created_at >= current_date - interval '${range * 2 - 1} days'
  `);
  if (!base?.length) return demoOverview(range);

  const [dailyRows, funnelRows, referrerRows, deviceRows, countryRows, siteRows] = await Promise.all([
    safeQuery<{ date: string; visits: string; leads: string }>(`
      select to_char(created_at, 'YYYY-MM-DD') as date,
             count(*) filter (where event_type = 'page_view')::text as visits,
             count(*) filter (where event_type = 'contact')::text as leads
      from events where ${win}
      group by 1 order by 1 asc
    `),
    safeQuery<{ event_type: string; total: string }>(`
      select event_type, count(*)::text as total from events
      where ${win} and event_type in ('page_view','project_view','contact','deal')
      group by 1
    `),
    safeQuery<{ name: string; total: string }>(`
      select referrer as name, count(*)::text as total from events
      where ${win} and event_type = 'page_view'
      group by 1 order by 2 desc limit 6
    `),
    safeQuery<{ name: string; total: string }>(`
      select device as name, count(*)::text as total from events
      where ${win} and event_type = 'page_view'
      group by 1 order by 2 desc
    `),
    safeQuery<{ name: string; total: string }>(`
      select country as name, count(*)::text as total from events
      where ${win} and event_type = 'page_view'
      group by 1 order by 2 desc limit 4
    `),
    safeQuery<{ slug: string; name: string; visits: string; leads: string }>(`
      select s.slug, s.name,
             count(*) filter (where e.event_type = 'page_view')::text as visits,
             count(*) filter (where e.event_type = 'contact')::text as leads
      from events e join sites s on s.id = e.site_id
      where e.created_at >= current_date - interval '${range - 1} days'
      group by s.slug, s.name
      order by 3 desc limit 6
    `),
  ]);

  if (!dailyRows || !funnelRows || !referrerRows || !deviceRows || !countryRows || !siteRows) {
    return demoOverview(range);
  }

  const labels: Record<string, string> = {
    page_view: "Kunjungan",
    project_view: "Lihat proyek",
    contact: "Hubungi",
    deal: "Deal",
  };
  const byDate = new Map(dailyRows.map((r) => [r.date, r]));
  const daily: DailyPoint[] = [];
  for (let i = range - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const r = byDate.get(date);
    daily.push({ date, visits: Number(r?.visits ?? 0), leads: Number(r?.leads ?? 0) });
  }

  const toMetrics = (rows: Array<{ name: string; total: string }>): Metric[] =>
    rows.map((r) => ({ name: r.name, total: Number(r.total) }));

  const visits = Number(base[0].visits);
  const leads = Number(base[0].leads);

  return {
    range,
    visits30: visits,
    visitsPrev: Number(base[0].prev),
    sessions30: Number(base[0].sessions),
    leads30: leads,
    deals30: Number(base[0].deals),
    conversion: visits ? (leads / visits) * 100 : 0,
    daily,
    funnel: ["page_view", "project_view", "contact", "deal"].map((type) => ({
      type,
      label: labels[type],
      total: Number(funnelRows.find((r) => r.event_type === type)?.total ?? 0),
    })),
    referrers: toMetrics(referrerRows),
    devices: toMetrics(deviceRows),
    countries: toMetrics(countryRows),
    topSites: siteRows.map((r) => ({
      slug: r.slug,
      name: r.name,
      visits: Number(r.visits),
      leads: Number(r.leads),
      conversion: Number(r.visits) ? (Number(r.leads) / Number(r.visits)) * 100 : 0,
    })),
  };
}

export async function getSites(): Promise<SiteRow[]> {
  const rows = await safeQuery<SiteRow>(`
    select s.id, s.slug, s.name, s.domain, s.category, s.status,
           to_char(s.launched_at, 'YYYY-MM-DD') as launched_at,
           c.name as client_name,
           count(e.id) filter (where e.event_type = 'page_view' and e.created_at >= current_date - interval '29 days')::int as "visits30",
           count(e.id) filter (where e.event_type = 'contact' and e.created_at >= current_date - interval '29 days')::int as "leads30",
           to_char(max(e.created_at), 'YYYY-MM-DD HH24:MI') as last_event
    from sites s
    left join clients c on c.id = s.client_id
    left join events e on e.site_id = s.id
    group by s.id, s.slug, s.name, s.domain, s.category, s.status, s.launched_at, c.name
    order by "visits30" desc
  `);
  if (rows) return rows;
  return demoSites.slice().sort((a, b) => b.visits30 - a.visits30);
}

export async function getClients(): Promise<ClientRow[]> {
  const rows = await safeQuery<ClientRow>(`
    select c.id, c.slug, c.name, c.industry, c.contact_name, c.contact_email, c.status,
           to_char(c.since, 'YYYY-MM-DD') as since, c.retainer, c.notes,
           count(s.id)::int as sites
    from clients c
    left join sites s on s.client_id = c.id
    group by c.id
    order by case c.status when 'aktif' then 0 when 'perawatan' then 1 else 2 end, c.name
  `);
  if (rows) return rows;
  return demoClients;
}

export async function getEvents(options: { site?: string; type?: string; limit?: number } = {}): Promise<EventRow[]> {
  const limit = Math.min(200, Math.max(10, options.limit ?? 60));
  const rows = await safeQuery<EventRow>(
    `select e.id, s.name as site_name, s.slug as site_slug, e.event_type, e.path, e.referrer,
            e.country, e.device, e.session_id,
            to_char(e.created_at, 'YYYY-MM-DD HH24:MI') as created_at
     from events e join sites s on s.id = e.site_id
     where ($1 = '' or s.slug = $1)
       and ($2 = '' or e.event_type = $2)
     order by e.created_at desc
     limit $3`,
    [options.site ?? "", options.type ?? "", limit],
  );
  if (rows) return rows;
  const recent = demoSnapshot.recent
    .filter((e) => (!options.site || e.siteSlug === options.site) && (!options.type || e.type === options.type))
    .slice(0, limit);
  return recent.map((e, i) => {
    const site = demoSites.find((s) => s.slug === e.siteSlug);
    return {
      id: i + 1,
      site_name: site?.name ?? e.siteSlug,
      site_slug: e.siteSlug,
      event_type: e.type,
      path: e.path,
      referrer: e.referrer,
      country: e.country,
      device: e.device,
      session_id: "demo",
      created_at: e.createdAt.slice(0, 16).replace("T", " "),
    };
  });
}

export function getDemoSites() {
  return demoSites;
}
