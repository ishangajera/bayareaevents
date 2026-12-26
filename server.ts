import express from 'express';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
const SOURCES_FILE = path.join(DATA_DIR, 'sources.json');
const UA =
  'Mozilla/5.0 (compatible; BayAreaFamilyEventsBot/2.0; +https://github.com/ishangajera/bay-area-family-events)';

const COLLECTOR_PATCH_DIFF = `# Bay Area Family Events — Collector Fix Summary
# Apply these targeted fixes to scripts/collect_events.py & data/sources.json

## 1. Fix Outdoor Supply Hardware parse_error ('int' object is not iterable)
# In event_records(obj) around line 40:
- typ = obj.get("@type", [])
- if isinstance(typ, str): typ = [typ]
+ typ = obj.get("@type", [])
+ if isinstance(typ, list):
+     types = typ
+ elif isinstance(typ, str):
+     types = [typ]
+ else:
+     types = []
+ if any(str(t).lower() == "event" for t in types):

## 2. Fix 510 Families (404 at /calendar.ics -> 473 VEVENTs at /events/?ical=1)
# In collect(source) around line 545:
- feed_url = "https://www.510families.com/calendar.ics"
+ feed_url = source.get("feed_url") or "https://www.510families.com/events/?ical=1"

## 3. Add Berkeley Public Library Communico JSON adapter (was dynamic_content)
# Endpoint: https://berkeleypubliclibrary.libnet.info/eeventcaldata?event_type=0&req=<JSON>
# IMPORTANT: private_event is string "0" when public (do NOT check truthiness directly).
# Filter agesArray/tagsArray for: Early Childhood, Children, Kids, Family, Storytime, Preteens, All Ages.

## 4. Expand discover_event_links() for Cal Academy & Bay Area Discovery Museum
# Currently only checks: ("/v2/events/", "/event/", "/events/event/", "/event-details/", "/calendar/event/")
# Add support for:
+ "/events/programs/", "/events/planetarium-show/", "/events/special-events/"
# For WordPress event slugs like BADM (/events/winter-wonderlab/), match /events/[a-z0-9-]+/
# while excluding category/archive pages.

## 5. Switch San Leandro & Union City from blocked /Calendar.aspx to CivicPlus RSS
# San Leandro: https://www.sanleandro.org/RSSFeed.aspx?ModID=58&CID=All-calendar.xml (HTTP 200, live events)
# Union City:  https://www.unioncity.org/RSSFeed.aspx?ModID=58&CID=All-calendar.xml (HTTP 200, valid XML)

## 6. Fix dead/moved URLs & WordPress Tribe REST APIs
# Chinmaya Mission San Jose: https://www.cmsj.org/events/ (replaces SSL-broken /lander domain)
# Children's Creativity Museum: https://creativity.org/ (replaces 404 /events/)
# MOCHA: https://mocha.org/ (replaces 404 /events/)
# JCNC: https://jcnc.org/wp-json/tribe/events/v1/events
# KKNC: https://kknc.org/wp-json/tribe/events/v1/events

## 7. Frontend timezone bug in app.js
# Always format timestamps with timeZone: "America/Los_Angeles" in Intl.DateTimeFormat!
# Without it, viewers in UTC see daytime Pacific events shifted +8 hours (e.g., 2:00 AM).
# Also format price === "0" as "Free" and drop noise links ending in .pdf / job openings.
`;

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private or local hostnames cannot be probed.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Private IP addresses cannot be probed.');
    }
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
    throw new Error('Hostname resolves to a restricted network address.');
  }
  return parsed;
}

function detectFormats(body: string, contentType: string): { formats: string[]; waf: boolean } {
  const formats: string[] = [];
  const lower = body.toLowerCase();
  if (body.includes('BEGIN:VCALENDAR') || body.includes('BEGIN:VEVENT')) {
    const count = (body.match(/BEGIN:VEVENT/gi) || []).length;
    formats.push(`iCalendar (${count} events)`);
  }
  if (/<rss[\s>]|<feed[\s>]/i.test(body)) {
    const count = (body.match(/<(?:item|entry)[\s>]/gi) || []).length;
    formats.push(`RSS/Atom (${count} items)`);
  }
  if (contentType.includes('json') || body.trim().startsWith('{') || body.trim().startsWith('[')) {
    try {
      const json = JSON.parse(body);
      if (Array.isArray(json)) {
        formats.push(`JSON array (${json.length} records)`);
      } else if (json && Array.isArray(json.events)) {
        formats.push(`Tribe/Events JSON (${json.events.length} events)`);
      } else {
        formats.push('JSON payload');
      }
    } catch {
      // ignore malformed json
    }
  }
  if (/application\/ld\+json/i.test(body)) {
    if (/"@type"\s*:\s*"?event"?/i.test(body)) {
      formats.push('Schema.org Event JSON-LD');
    } else {
      formats.push('JSON-LD (non-event)');
    }
  }
  if (/\/events\/[a-z0-9-]+/i.test(body)) {
    const matches = new Set(body.match(/\/events\/[a-z0-9-]+/gi) || []);
    if (matches.size >= 2) formats.push(`Event detail links (${matches.size})`);
  }
  if (body.includes('eeventcaldata')) {
    formats.push('Communico/LibNet endpoint');
  }
  const waf =
    lower.includes('cf-browser-verification') ||
    lower.includes('just a moment...') ||
    lower.includes('access denied') ||
    lower.includes('request blocked') ||
    lower.includes('attention required! | cloudflare') ||
    (body.length < 7000 && lower.includes('cloudflare'));
  return { formats, waf };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/events', (_req, res) => {
    try {
      const raw = fs.readFileSync(EVENTS_FILE, 'utf8');
      res.type('application/json').send(raw);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load events feed.' });
    }
  });

  app.get('/api/sources', (_req, res) => {
    try {
      const raw = fs.readFileSync(SOURCES_FILE, 'utf8');
      res.type('application/json').send(raw);
    } catch {
      res.status(500).json({ error: 'Failed to load sources config.' });
    }
  });

  app.get('/api/export/sources', (_req, res) => {
    try {
      const raw = fs.readFileSync(SOURCES_FILE, 'utf8');
      res.setHeader('Content-Disposition', 'attachment; filename="sources-fixed.json"');
      res.type('application/json').send(raw);
    } catch {
      res.status(500).json({ error: 'Failed to export fixed sources.json.' });
    }
  });

  app.get('/api/export/patch', (_req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="collect-events-fixes.md"');
    res.type('text/markdown; charset=utf-8').send(COLLECTOR_PATCH_DIFF);
  });

  app.post('/api/sources/check', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Please provide a public URL to check.' });
      return;
    }

    let safeUrl: URL;
    try {
      safeUrl = await validatePublicUrl(rawUrl);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid URL.' });
      return;
    }

    const started = Date.now();
    try {
      let currentUrl = safeUrl.toString().includes('eeventcaldata') && !safeUrl.search
        ? `${safeUrl.toString()}?event_type=0&req=${encodeURIComponent(
            JSON.stringify({ private: false, date: '2026-12-25', days: 30, locations: [], ages: [], types: [] })
          )}`
        : safeUrl.toString();

      let response: Response | null = null;
      for (let hop = 0; hop < 4; hop++) {
        response = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': UA,
            Accept: 'text/html,application/xhtml+xml,application/xml,application/json,text/calendar,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          signal: AbortSignal.timeout(9000),
        });
        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          if (!location) break;
          const nextUrl = new URL(location, currentUrl).toString();
          await validatePublicUrl(nextUrl);
          currentUrl = nextUrl;
          continue;
        }
        break;
      }
      if (!response) throw new Error('No response received.');

      const contentType = response.headers.get('content-type') || '';
      const text = await response.text();
      const { formats, waf } = detectFormats(text, contentType);
      const ok = response.status >= 200 && response.status < 300 && !waf;

      res.json({
        url: rawUrl,
        ok,
        http_status: response.status,
        content_type: contentType.split(';')[0] || 'unknown',
        bytes: Buffer.byteLength(text, 'utf8'),
        duration_ms: Date.now() - started,
        detected_formats: formats,
        waf_detected: waf || response.status === 403 || response.status === 405 || response.status === 429,
        error:
          response.status >= 400
            ? `HTTP ${response.status} ${response.statusText}`
            : waf
              ? 'Response appears to be a WAF/Cloudflare bot challenge page'
              : null,
        checked_at: new Date().toISOString(),
      });
    } catch (err) {
      res.json({
        url: rawUrl,
        ok: false,
        http_status: null,
        content_type: '',
        bytes: 0,
        duration_ms: Date.now() - started,
        detected_formats: [],
        waf_detected: false,
        error: err instanceof Error ? err.message : 'Network error while probing source.',
        checked_at: new Date().toISOString(),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bay Area Family Events server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
