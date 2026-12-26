import React from 'react';
import { ArrowDown, ArrowUp, Download, ExternalLink, Trash2 } from 'lucide-react';
import type { FamilyEvent } from '../types';
import {
  buildItineraryIcs,
  formatEventFullDate,
  formatEventTimeRange,
} from '../utils/eventUtils';

interface PlannerViewProps {
  itinerary: FamilyEvent[];
  onMove: (index: number, delta: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onBrowseEvents: () => void;
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  itinerary,
  onMove,
  onRemove,
  onClear,
  onBrowseEvents,
}) => {
  const handleDownloadIcs = () => {
    const ics = buildItineraryIcs(itinerary);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bay-area-family-day.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (itinerary.length === 0) {
    return (
      <div className="rounded-xl border border-[#E6E2DA] bg-white px-6 py-14 text-center">
        <h2 className="font-display text-2xl font-medium text-[#1C1917]">
          Your day is a blank canvas
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#5C5852]">
          Save events from the list, calendar, or map to organize your family outing and export an
          iCalendar file to your phone.
        </p>
        <button
          type="button"
          onClick={onBrowseEvents}
          className="mt-6 rounded-lg bg-[#1B5E3F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#144730] cursor-pointer"
        >
          Browse events
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E6E2DA] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E2DA] px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-display text-xl font-medium text-[#1C1917]">
            My Day · {itinerary.length} {itinerary.length === 1 ? 'stop' : 'stops'}
          </h2>
          <p className="mt-0.5 text-xs text-[#5C5852]">
            Saved locally in this browser. Reorder stops or export to Apple/Google Calendar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadIcs}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#144730] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export .ics</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="whitespace-nowrap rounded-lg border border-[#D6D0C4] px-3.5 py-2 text-xs font-medium text-[#5C5852] transition-colors hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
          >
            Clear all
          </button>
        </div>
      </div>

      <ol className="divide-y divide-[#ECE8E0]">
        {itinerary.map((ev, index) => (
          <li
            key={ev.id}
            className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div className="flex items-start gap-4">
              <span className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#857F77]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-base font-semibold text-[#1C1917]">{ev.title}</h3>
                <p className="mt-0.5 text-sm text-[#5C5852]">
                  {formatEventFullDate(ev.start)} ·{' '}
                  <span className="font-mono text-xs tabular-nums">
                    {formatEventTimeRange(ev)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[#857F77]">{ev.venue}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pl-8 sm:pl-0">
              {ev.source_url && (
                <a
                  href={ev.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open details for '${ev.title}'`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2DA] text-[#5C5852] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onMove(index, -1)}
                disabled={index === 0}
                aria-label={`Move '${ev.title}' up`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2DA] text-[#1C1917] transition-colors hover:border-[#1B5E3F] disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onMove(index, 1)}
                disabled={index === itinerary.length - 1}
                aria-label={`Move '${ev.title}' down`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2DA] text-[#1C1917] transition-colors hover:border-[#1B5E3F] disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(ev.id)}
                aria-label={`Remove '${ev.title}'`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E2DA] text-[#5C5852] transition-colors hover:border-[#991B1B] hover:text-[#991B1B] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
