import type { EventFilters, FamilyEvent, SourceRootCause } from '../types';

export const BAY_AREA_TZ = 'America/Los_Angeles';

const PACIFIC_DATE_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: BAY_AREA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const PACIFIC_SHORT_MONTH = new Intl.DateTimeFormat('en-US', {
  timeZone: BAY_AREA_TZ,
  month: 'short',
});

const PACIFIC_WEEKDAY_SHORT = new Intl.DateTimeFormat('en-US', {
  timeZone: BAY_AREA_TZ,
  weekday: 'short',
});

const PACIFIC_TIME = new Intl.DateTimeFormat('en-US', {
  timeZone: BAY_AREA_TZ,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const PACIFIC_FULL_DATE = new Intl.DateTimeFormat('en-US', {
  timeZone: BAY_AREA_TZ,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

/**
 * Parses an ISO timestamp into a Date. If the timestamp has no explicit offset
 * (naive local time from a Bay Area source), treat it as Pacific Time rather
 * than the viewer's browser timezone so UTC visitors don't see shifted hours.
 */
export function parseEventDate(iso: string): Date | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  const hasOffset = /(Z|[+-]\d{2}:\d{2})$/i.test(trimmed);
  let normalized = trimmed;
  if (!hasOffset) {
    const monthMatch = trimmed.match(/^\d{4}-(\d{2})-/);
    const month = monthMatch ? Number(monthMatch[1]) : 1;
    const offset = month >= 3 && month <= 10 ? '-07:00' : '-08:00';
    normalized = trimmed.includes('T') ? `${trimmed}${offset}` : `${trimmed}T00:00:00${offset}`;
  }
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Returns YYYY-MM-DD in America/Los_Angeles timezone. */
export function getPacificDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? parseEventDate(isoOrDate) : isoOrDate;
  if (!d || Number.isNaN(d.getTime())) return '';
  const parts = PACIFIC_DATE_PARTS.formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

export function getEventDayBadge(iso: string): { month: string; day: string; weekday: string } {
  const d = parseEventDate(iso);
  if (!d) return { month: 'TBD', day: '—', weekday: '' };
  const parts = PACIFIC_DATE_PARTS.formatToParts(d);
  const day = String(Number(parts.find((p) => p.type === 'day')?.value ?? '1'));
  return {
    month: PACIFIC_SHORT_MONTH.format(d).toUpperCase(),
    day,
    weekday: PACIFIC_WEEKDAY_SHORT.format(d),
  };
}

export function formatEventTimeRange(event: Pick<FamilyEvent, 'start' | 'end' | 'time_known'>): string {
  if (!event.time_known) return 'Time not listed';
  const start = parseEventDate(event.start);
  if (!start) return 'Time not listed';
  const startStr = PACIFIC_TIME.format(start);
  if (!event.end) return `${startStr} PT`;
  const end = parseEventDate(event.end);
  if (!end || end.getTime() <= start.getTime()) return `${startStr} PT`;
  const endStr = PACIFIC_TIME.format(end);
  if (endStr === startStr) return `${startStr} PT`;
  return `${startStr} – ${endStr} PT`;
}

export function formatEventFullDate(iso: string): string {
  const d = parseEventDate(iso);
  if (!d) return 'Date TBD';
  return PACIFIC_FULL_DATE.format(d);
}

export function formatPriceLabel(raw: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return '';
  if (/^0(\.00)?$/.test(cleaned) || /^free$/i.test(cleaned)) return 'Free';
  return cleaned.replace(/\$\s+(\d)/g, '$$$1');
}

export function filterEvents(
  events: FamilyEvent[],
  filters: EventFilters,
  referenceDate: Date = new Date()
): FamilyEvent[] {
  const refKey = getPacificDateKey(referenceDate);
  const refStart = parseEventDate(`${refKey}T00:00:00`);
  const refMs = refStart ? refStart.getTime() : referenceDate.getTime();
  const windowDays = filters.when === 'all' ? 9999 : Number(filters.when);
  const maxMs = refMs + windowDays * 86400_000 + 86399_000;
  const query = filters.search.trim().toLowerCase();

  return events.filter((ev) => {
    if (filters.onlyRecovered && !ev.recovered) return false;
    if (filters.region !== 'all' && ev.region !== filters.region) return false;
    if (filters.category !== 'all' && ev.category !== filters.category) return false;
    if (filters.age !== 'all' && ev.age_group !== filters.age && ev.age_group !== 'All ages') {
      return false;
    }
    if (filters.price === 'free') {
      const p = formatPriceLabel(ev.price).toLowerCase();
      if (p !== 'free') return false;
    }

    const evDate = parseEventDate(ev.start);
    if (!evDate) return false;

    if (filters.specificDate) {
      if (getPacificDateKey(evDate) !== filters.specificDate) return false;
    } else if (filters.when !== 'all') {
      if (evDate.getTime() < refMs - 86400_000 || evDate.getTime() > maxMs) return false;
    }

    if (query) {
      const haystack = `${ev.title} ${ev.venue} ${ev.city} ${ev.region} ${ev.source_name} ${ev.category} ${ev.description}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function groupEventsByPacificDay(events: FamilyEvent[]): Map<string, FamilyEvent[]> {
  const map = new Map<string, FamilyEvent[]>();
  for (const ev of events) {
    const key = getPacificDateKey(ev.start);
    if (!key) continue;
    const arr = map.get(key) || [];
    arr.push(ev);
    map.set(key, arr);
  }
  return map;
}

export function buildItineraryIcs(itinerary: FamilyEvent[]): string {
  const fmtUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');

  const esc = (s: string) =>
    String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bay Area Family Events//Itinerary//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-TIMEZONE:America/Los_Angeles',
  ];

  for (const ev of itinerary) {
    const start = parseEventDate(ev.start);
    if (!start) continue;
    const end = ev.end ? parseEventDate(ev.end) : null;
    const safeEnd = end && end.getTime() > start.getTime() ? end : new Date(start.getTime() + 3600_000);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@bay-area-family-events`);
    lines.push(`DTSTART:${fmtUtc(start)}`);
    lines.push(`DTEND:${fmtUtc(safeEnd)}`);
    lines.push(`SUMMARY:${esc(ev.title)}`);
    lines.push(`LOCATION:${esc([ev.venue, ev.city, 'CA'].filter(Boolean).join(', '))}`);
    lines.push(`DESCRIPTION:${esc(`${ev.description}\nSource: ${ev.source_url}`)}`);
    if (ev.source_url) lines.push(`URL:${ev.source_url}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export const ROOT_CAUSE_META: Record<
  SourceRootCause,
  { label: string; shortLabel: string; toneClass: string }
> = {
  healthy: { label: 'Working', shortLabel: 'Working', toneClass: 'text-[#1B5E3F]' },
  moved_url: { label: 'Moved or 404 URL', shortLabel: 'Moved URL', toneClass: 'text-[#9A3412]' },
  dynamic_js: { label: 'JavaScript shell', shortLabel: 'JS shell', toneClass: 'text-[#7C2D12]' },
  waf_blocked: { label: 'WAF / bot blocked', shortLabel: 'WAF blocked', toneClass: 'text-[#991B1B]' },
  parser_gap: { label: 'Parser missed links', shortLabel: 'Parser gap', toneClass: 'text-[#1E3A8A]' },
  code_bug: { label: 'Collector code bug', shortLabel: 'Code bug', toneClass: 'text-[#991B1B]' },
  zero_events: { label: 'No dated events exposed', shortLabel: 'Zero events', toneClass: 'text-[#5C5852]' },
  network_error: { label: 'TLS / network error', shortLabel: 'Network error', toneClass: 'text-[#991B1B]' },
  none: { label: 'Other', shortLabel: 'Other', toneClass: 'text-[#5C5852]' },
};
