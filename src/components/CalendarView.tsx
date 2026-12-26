import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FamilyEvent } from '../types';
import {
  formatEventTimeRange,
  groupEventsByPacificDay,
} from '../utils/eventUtils';

interface CalendarViewProps {
  events: FamilyEvent[];
  savedIds: Set<string>;
  onToggleSave: (event: FamilyEvent) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  savedIds,
  onToggleSave,
}) => {
  const [cursor, setCursor] = useState({ year: 2026, month: 11 }); // Dec 2026
  const [selectedDayKey, setSelectedDayKey] = useState<string>('2026-12-26');

  const byDay = useMemo(() => groupEventsByPacificDay(events), [events]);

  const firstDayWeekday = new Date(cursor.year, cursor.month, 1).getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const selectedEvents = byDay.get(selectedDayKey) || [];

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-xl border border-[#E6E2DA] bg-white">
        <div className="flex items-center justify-between border-b border-[#E6E2DA] px-5 py-4">
          <h2 className="font-display text-xl font-medium text-[#1C1917]">
            {MONTH_NAMES[cursor.month]} {cursor.year}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6D0C4] text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6D0C4] text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-[#E6E2DA] bg-[#F9F8F5] text-center text-xs font-medium text-[#5C5852]">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-2.5">
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[#ECE8E0]">
          {Array.from({ length: firstDayWeekday }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[88px] bg-[#FAF9F6]" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const mm = String(cursor.month + 1).padStart(2, '0');
            const dd = String(dayNum).padStart(2, '0');
            const key = `${cursor.year}-${mm}-${dd}`;
            const dayEvents = byDay.get(key) || [];
            const isSelected = selectedDayKey === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDayKey(key)}
                className={`min-h-[88px] p-2 text-left align-top transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1B5E3F] cursor-pointer ${
                  isSelected ? 'bg-[#EDF4F0]' : 'bg-white hover:bg-[#F9F8F5]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isSelected ? 'font-semibold text-[#1B5E3F]' : 'text-[#1C1917]'
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-[#5C5852]">
                      {dayEvents.length}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 space-y-1">
                  {dayEvents.slice(0, 2).map((ev) => (
                    <p
                      key={ev.id}
                      className="truncate text-[11px] leading-tight text-[#3E3A35]"
                      title={ev.title}
                    >
                      {ev.title}
                    </p>
                  ))}
                  {dayEvents.length > 2 && (
                    <p className="text-[11px] font-medium text-[#1B5E3F]">
                      +{dayEvents.length - 2} more
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[#E6E2DA] bg-white p-5">
        <h3 className="font-display text-lg font-medium text-[#1C1917]">
          Events on {selectedDayKey} (Pacific Time)
        </h3>
        {selectedEvents.length === 0 ? (
          <p className="mt-2 text-sm text-[#5C5852]">
            No matching events scheduled for this date. Try selecting another day or widening your
            filters.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#ECE8E0]">
            {selectedEvents.map((ev) => {
              const saved = savedIds.has(ev.id);
              return (
                <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1917]">{ev.title}</p>
                    <p className="mt-0.5 text-xs text-[#5C5852]">
                      <span className="font-mono tabular-nums">{formatEventTimeRange(ev)}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{ev.venue}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSave(ev)}
                    className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      saved
                        ? 'border-[#1B5E3F] bg-[#EDF4F0] text-[#1B5E3F]'
                        : 'border-[#D6D0C4] text-[#1C1917] hover:border-[#1B5E3F]'
                    }`}
                  >
                    {saved ? 'In my day' : 'Add to my day'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
