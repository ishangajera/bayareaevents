import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildItineraryIcs,
  filterEvents,
  formatEventTimeRange,
  formatPriceLabel,
  getEventDayBadge,
  getPacificDateKey,
  parseEventDate,
} from './eventUtils';
import type { EventFilters, FamilyEvent } from '../types';

const BASE_EVENT: FamilyEvent = {
  id: 'ev-1',
  title: 'Family Astronomy: Mysteries of the Sun',
  description: 'Explore solar science with telescopes and hands-on crafts.',
  start: '2027-01-22T18:00:00-08:00',
  end: '2027-01-22T20:00:00-08:00',
  time_known: true,
  venue: 'Chabot Space & Science Center',
  city: 'Oakland',
  region: 'East Bay',
  lat: 37.8189,
  lon: -122.1815,
  category: 'Museum & Science',
  age_group: 'All ages',
  price: '0',
  community: 'Museum & science',
  source_name: 'Chabot Space & Science Center',
  source_url: 'https://chabotspace.org/events/',
  registration_url: null,
  recovered: false,
};

const DEFAULT_FILTERS: EventFilters = {
  region: 'all',
  category: 'all',
  age: 'all',
  when: '30',
  price: 'all',
  specificDate: '',
  search: '',
  onlyRecovered: false,
};

test('formats event times in Pacific Time rather than UTC', () => {
  // 2027-01-22T18:00:00-08:00 is 2027-01-23T02:00:00Z in UTC — must display 6:00 PM – 8:00 PM PT
  assert.equal(formatEventTimeRange(BASE_EVENT), '6:00 PM – 8:00 PM PT');
  assert.equal(getPacificDateKey(BASE_EVENT.start), '2027-01-22');
  const badge = getEventDayBadge(BASE_EVENT.start);
  assert.equal(badge.month, 'JAN');
  assert.equal(badge.day, '22');
});

test('treats naive timestamps as Pacific Time', () => {
  const d = parseEventDate('2026-12-26T10:30:00');
  assert.ok(d);
  assert.equal(
    formatEventTimeRange({ start: '2026-12-26T10:30:00', end: '2026-12-26T11:30:00', time_known: true }),
    '10:30 AM – 11:30 AM PT'
  );
});

test('normalizes raw price strings cleanly', () => {
  assert.equal(formatPriceLabel('0'), 'Free');
  assert.equal(formatPriceLabel('0.00'), 'Free');
  assert.equal(formatPriceLabel('free'), 'Free');
  assert.equal(formatPriceLabel('$ 51'), '$51');
  assert.equal(formatPriceLabel('$ 12.50'), '$12.50');
  assert.equal(formatPriceLabel(''), '');
});

test('filters events by region, price, search, and recovered flag', () => {
  const paidRecovered: FamilyEvent = {
    ...BASE_EVENT,
    id: 'ev-2',
    title: 'Rainbow Rox Music Storytime',
    region: 'East Bay',
    category: 'Library',
    price: '$15',
    recovered: true,
    start: '2026-12-28T10:30:00-08:00',
    end: '2026-12-28T11:15:00-08:00',
  };
  const sfEvent: FamilyEvent = {
    ...BASE_EVENT,
    id: 'ev-3',
    title: 'Penguin Feeding',
    region: 'San Francisco',
    category: 'Museum & Science',
    price: 'Museum admission',
    start: '2026-12-29T10:30:00-08:00',
    end: '2026-12-29T11:00:00-08:00',
  };

  const ref = new Date('2026-12-25T12:00:00-08:00');
  const list = [BASE_EVENT, paidRecovered, sfEvent];

  assert.equal(filterEvents(list, DEFAULT_FILTERS, ref).length, 3);
  assert.equal(filterEvents(list, { ...DEFAULT_FILTERS, region: 'San Francisco' }, ref).length, 1);
  assert.equal(filterEvents(list, { ...DEFAULT_FILTERS, price: 'free' }, ref).length, 1);
  assert.equal(filterEvents(list, { ...DEFAULT_FILTERS, onlyRecovered: true }, ref).length, 1);
  assert.equal(filterEvents(list, { ...DEFAULT_FILTERS, search: 'penguin' }, ref)[0].id, 'ev-3');
  assert.equal(filterEvents(list, { ...DEFAULT_FILTERS, specificDate: '2026-12-28' }, ref)[0].id, 'ev-2');
});

test('generates valid ICS calendar export for itinerary', () => {
  const ics = buildItineraryIcs([BASE_EVENT]);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('SUMMARY:Family Astronomy: Mysteries of the Sun'));
  assert.ok(ics.includes('DTSTART:20270123T020000Z'));
  assert.ok(ics.includes('END:VCALENDAR'));
});
