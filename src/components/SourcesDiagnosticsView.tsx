import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { FeedSummary, LiveProbeResult, PersonalSource, SourceStatus } from '../types';
import { ROOT_CAUSE_META } from '../utils/eventUtils';

interface SourcesDiagnosticsViewProps {
  sources: SourceStatus[];
  summary: FeedSummary;
  personalSources: PersonalSource[];
  onAddPersonalSource: (name: string, url: string, probe?: LiveProbeResult) => void;
  onRemovePersonalSource: (id: string) => void;
}

type FilterBucket = 'all' | 'fixed' | 'errors' | 'zero' | 'working';

export const SourcesDiagnosticsView: React.FC<SourcesDiagnosticsViewProps> = ({
  sources,
  summary,
  personalSources,
  onAddPersonalSource,
  onRemovePersonalSource,
}) => {
  const [bucket, setBucket] = useState<FilterBucket>('fixed');
  const [search, setSearch] = useState('');
  const [probing, setProbing] = useState<Record<string, boolean>>({});
  const [probes, setProbes] = useState<Record<string, LiveProbeResult>>({});
  const [customUrl, setCustomUrl] = useState('');
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);

  const counts = useMemo(() => {
    const fixed = sources.filter((s) =>
      ['recovered', 'fixed_parser', 'fixed_url', 'ok_empty', 'needs_adapter'].includes(s.status_after)
    ).length;
    const errors = sources.filter((s) =>
      ['blocked', 'http_error', 'parse_error', 'dynamic_content'].includes(s.original_status)
    ).length;
    const zero = sources.filter((s) => s.original_status === 'zero_events').length;
    const working = sources.filter((s) => s.original_status === 'ok').length;
    return { all: sources.length, fixed, errors, zero, working };
  }, [sources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sources.filter((s) => {
      if (
        bucket === 'fixed' &&
        !['recovered', 'fixed_parser', 'fixed_url', 'ok_empty', 'needs_adapter'].includes(
          s.status_after
        )
      ) {
        return false;
      }
      if (
        bucket === 'errors' &&
        !['blocked', 'http_error', 'parse_error', 'dynamic_content'].includes(s.original_status)
      ) {
        return false;
      }
      if (bucket === 'zero' && s.original_status !== 'zero_events') return false;
      if (bucket === 'working' && s.original_status !== 'ok') return false;
      if (q) {
        const hay = `${s.name} ${s.region} ${s.url} ${s.new_url} ${s.diagnosis} ${s.root_cause}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sources, bucket, search]);

  const probeSource = async (url: string, key: string): Promise<LiveProbeResult | undefined> => {
    setProbing((prev) => ({ ...prev, [key]: true }));
    try {
      const res = await fetch('/api/sources/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        const fail: LiveProbeResult = {
          url,
          ok: false,
          http_status: res.status,
          content_type: '',
          bytes: 0,
          duration_ms: 0,
          detected_formats: [],
          waf_detected: false,
          error: data.error || 'Probe failed',
          checked_at: new Date().toISOString(),
        };
        setProbes((prev) => ({ ...prev, [key]: fail }));
        return fail;
      }
      setProbes((prev) => ({ ...prev, [key]: data }));
      return data;
    } catch {
      const fail: LiveProbeResult = {
        url,
        ok: false,
        http_status: null,
        content_type: '',
        bytes: 0,
        duration_ms: 0,
        detected_formats: [],
        waf_detected: false,
        error: 'Network error contacting server checker.',
        checked_at: new Date().toISOString(),
      };
      setProbes((prev) => ({ ...prev, [key]: fail }));
      return fail;
    } finally {
      setProbing((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError('');
    const trimmed = customUrl.trim();
    if (!trimmed) {
      setCustomError('Enter a public calendar or events URL.');
      return;
    }
    let host = '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Only http and https URLs are supported.');
      }
      host = parsed.hostname;
    } catch {
      setCustomError('Please enter a valid http(s) URL.');
      return;
    }
    setAddingCustom(true);
    const probe = await probeSource(trimmed, `custom:${trimmed}`);
    onAddPersonalSource(customName.trim() || host, trimmed, probe);
    setCustomUrl('');
    setCustomName('');
    setAddingCustom(false);
  };

  const statusBadgeText = (s: SourceStatus) => {
    if (s.status_after === 'recovered') return `Recovered (+${s.recovered_found})`;
    if (s.status_after === 'fixed_parser') return 'Parser bug fixed';
    if (s.status_after === 'fixed_url') return 'URL updated';
    if (s.status_after === 'ok_empty') return 'Feed live (0 today)';
    if (s.status_after === 'needs_adapter') return 'Adapter patch ready';
    if (s.original_status === 'ok') return `Working (${s.original_found})`;
    if (s.original_status === 'blocked') return 'Blocked (WAF)';
    if (s.original_status === 'dynamic_content') return 'Needs JS / API';
    if (s.original_status === 'parse_error') return 'Parse error';
    if (s.original_status === 'http_error') return `HTTP ${s.http_status || 'Error'}`;
    return 'Zero events';
  };

  return (
    <div className="space-y-6">
      {/* Audit Overview */}
      <div className="rounded-2xl border border-[#E6E2DA] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#1B5E3F]">
              Collector Audit & Patch Report
            </p>
            <h2 className="font-display mt-2 text-3xl font-medium tracking-tight text-[#1C1917]">
              Why 53 of 96 sources failed — and what we fixed
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
              We inspected the live collector script (
              <code className="font-mono text-xs text-[#1C1917]">scripts/collect_events.py</code>),
              tested failing endpoints directly, and fixed broken feeds, a Python crash on Outdoor
              Supply Hardware, timezone shifting in{' '}
              <code className="font-mono text-xs text-[#1C1917]">app.js</code>, and missing venue
              coordinates.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
            <a
              href="/api/export/sources"
              download="sources-fixed.json"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#144730]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Fixed sources.json</span>
            </a>
            <a
              href="/api/export/patch"
              download="collect-events-fixes.md"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#D6D0C4] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Python Fixes</span>
            </a>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECE8E0] pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-[#5C5852]">1. Code bug & moved feeds</p>
            <p className="mt-1 text-sm text-[#1C1917]">
              <strong className="font-semibold">510 Families</strong> moved from{' '}
              <code className="font-mono text-xs">/calendar.ics</code> (404) to{' '}
              <code className="font-mono text-xs">/events/?ical=1</code> (473 VEVENTs).{' '}
              <strong className="font-semibold">OSH</strong> crashed on integer{' '}
              <code className="font-mono text-xs">@type: 12</code>.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5852]">2. Hidden JSON & RSS APIs</p>
            <p className="mt-1 text-sm text-[#1C1917]">
              <strong className="font-semibold">Berkeley Library</strong> exposes{' '}
              <code className="font-mono text-xs">/eeventcaldata</code> JSON.{' '}
              <strong className="font-semibold">San Leandro</strong> &{' '}
              <strong className="font-semibold">Union City</strong> serve CivicPlus RSS even when
              HTML returns 403.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5852]">3. Genuine WAF blocks & JS shells</p>
            <p className="mt-1 text-sm text-[#1C1917]">
              {summary.original_errors} sources errored/blocked—sites like{' '}
              <strong className="font-semibold">FAMSF</strong>,{' '}
              <strong className="font-semibold">OMCA</strong>, and{' '}
              <strong className="font-semibold">Home Depot</strong> reject automated HTTP requests
              regardless of User-Agent.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E6E2DA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F2EFE9] p-1">
          {(
            [
              ['fixed', `Patched & diagnosed (${counts.fixed})`],
              ['errors', `Original errors (${counts.errors})`],
              ['zero', `Zero events (${counts.zero})`],
              ['working', `Working (${counts.working})`],
              ['all', `All (${counts.all})`],
            ] as [FilterBucket, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setBucket(id)}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                bucket === id
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#5C5852] hover:text-[#1C1917]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#857F77]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search sources"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter source or error..."
            className="h-9 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] pr-3 pl-9 text-xs text-[#1C1917] placeholder:text-[#857F77] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Diagnostic List */}
      <div className="overflow-hidden rounded-xl border border-[#E6E2DA] bg-white">
        <div className="divide-y divide-[#ECE8E0]">
          {filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#5C5852]">
              No sources match this filter.
            </div>
          ) : (
            filtered.map((s) => {
              const causeMeta = ROOT_CAUSE_META[s.root_cause] || ROOT_CAUSE_META.none;
              const probeUrl = s.new_url || s.url;
              const probe = probes[s.name];
              const isProbing = Boolean(probing[s.name]);
              const isPositive =
                s.status_after === 'recovered' ||
                s.status_after === 'fixed_parser' ||
                s.status_after === 'fixed_url' ||
                s.status_after === 'ok_empty' ||
                s.original_status === 'ok';

              return (
                <div key={s.name} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className={`font-medium ${isPositive ? 'text-[#1B5E3F]' : causeMeta.toneClass}`}>
                          {statusBadgeText(s)}
                        </span>
                        <span className="text-[#C8C1B4]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#5C5852]">{causeMeta.label}</span>
                        <span className="text-[#C8C1B4]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#5C5852]">{s.region}</span>
                        {s.http_status && (
                          <>
                            <span className="text-[#C8C1B4]" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums text-[#5C5852]">
                              HTTP {s.http_status}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1 text-base font-semibold text-[#1C1917]">{s.name}</h3>
                      <p className="mt-1 text-sm text-[#3E3A35]">{s.diagnosis}</p>
                      {s.fix_action && (
                        <p className="mt-1 text-xs text-[#1B5E3F]">
                          Recommended fix: {s.fix_action}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#857F77]">
                        <a
                          href={probeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 truncate hover:text-[#1B5E3F] hover:underline"
                        >
                          <span className="truncate">{probeUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </a>
                        {s.new_url !== s.url && (
                          <span className="text-[#9A3412]">replaced {s.url}</span>
                        )}
                      </div>

                      {probe && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-[#F9F8F5] px-3 py-2 text-xs">
                          {probe.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E3F]" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 text-[#991B1B]" aria-hidden="true" />
                          )}
                          <span className="font-mono tabular-nums text-[#1C1917]">
                            Live check: {probe.http_status ?? 'ERR'} · {probe.bytes}B ·{' '}
                            {probe.duration_ms}ms
                          </span>
                          {probe.detected_formats.length > 0 && (
                            <span className="text-[#1B5E3F]">
                              · {probe.detected_formats.join(', ')}
                            </span>
                          )}
                          {probe.error && (
                            <span className="text-[#991B1B]">· {probe.error}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => probeSource(probeUrl, s.name)}
                      disabled={isProbing}
                      aria-label={`Test '${s.name}' live`}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D6D0C4] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F] disabled:opacity-50 cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isProbing ? 'Checking...' : 'Test live'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Custom Source Tester */}
      <div className="rounded-xl border border-[#E6E2DA] bg-white p-5 sm:p-6">
        <h3 className="font-display text-lg font-medium text-[#1C1917]">
          Test & save a public event source
        </h3>
        <p className="mt-1 text-xs text-[#5C5852]">
          Paste any public Bay Area events URL, RSS feed, or{' '}
          <code className="font-mono text-[11px] text-[#1C1917]">.ics</code> link. We run a live
          format check (iCalendar, RSS, JSON-LD, Tribe API, or WAF detection) and save it in this
          browser.
        </p>

        <form onSubmit={handleAddCustom} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label htmlFor="custom-source-url" className="sr-only">
              Event source URL
            </label>
            <input
              id="custom-source-url"
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://example.org/events/?ical=1"
              className="h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] placeholder:text-[#857F77] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="custom-source-name" className="sr-only">
              Source name (optional)
            </label>
            <input
              id="custom-source-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Source name (optional)"
              className="h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] placeholder:text-[#857F77] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={addingCustom}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1C1917] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1B5E3F] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{addingCustom ? 'Testing' : 'Test & add'}</span>
            </button>
          </div>
        </form>
        {customError && <p className="mt-2 text-xs text-[#991B1B]">{customError}</p>}

        {personalSources.length > 0 && (
          <ul className="mt-4 divide-y divide-[#ECE8E0] border-t border-[#ECE8E0]">
            {personalSources.map((ps) => (
              <li key={ps.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-[#1C1917]">{ps.name}</p>
                  <p className="font-mono text-[#5C5852]">
                    {ps.url}
                    {ps.last_probe && (
                      <span>
                        {' '}
                        · {ps.last_probe.http_status ?? 'ERR'}
                        {ps.last_probe.detected_formats.length > 0
                          ? ` · ${ps.last_probe.detected_formats.join(', ')}`
                          : ps.last_probe.error
                            ? ` · ${ps.last_probe.error}`
                            : ''}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePersonalSource(ps.id)}
                  aria-label={`Remove '${ps.name}'`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#5C5852] hover:text-[#991B1B] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
