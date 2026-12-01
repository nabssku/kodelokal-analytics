export type Metric = { name: string; total: number };

export type DailyPoint = { date: string; visits: number; leads: number };

export type FunnelStep = { type: string; label: string; total: number };

export type SiteRow = {
  id: number;
  slug: string;
  name: string;
  domain: string;
  category: string;
  status: string;
  launched_at: string;
  client_name: string | null;
  visits30: number;
  leads30: number;
  last_event: string | null;
};

export type ClientRow = {
  id: number;
  slug: string;
  name: string;
  industry: string;
  contact_name: string;
  contact_email: string;
  status: string;
  since: string;
  retainer: number;
  notes: string;
  sites: number;
};

export type EventRow = {
  id: number;
  site_name: string;
  site_slug: string;
  event_type: string;
  path: string;
  referrer: string;
  country: string;
  device: string;
  session_id: string;
  created_at: string;
};

export type Overview = {
  range: number;
  visits30: number;
  visitsPrev: number;
  sessions30: number;
  leads30: number;
  deals30: number;
  conversion: number;
  daily: DailyPoint[];
  funnel: FunnelStep[];
  referrers: Metric[];
  devices: Metric[];
  countries: Metric[];
  topSites: Array<{ slug: string; name: string; visits: number; leads: number; conversion: number }>;
};