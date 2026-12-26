import React from 'react';
import { Check, ExternalLink, Plus } from 'lucide-react';
import type { FamilyEvent } from '../types';
import {
  formatEventTimeRange,
  formatPriceLabel,
  getEventDayBadge,
} from '../utils/eventUtils';

interface EventCardProps {
  event: FamilyEvent;
  isSaved: boolean;
  onToggleSave: (event: FamilyEvent) => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, isSaved, onToggleSave }) => {
  const day = getEventDayBadge(event.start);
  const timeLabel = formatEventTimeRange(event);
  const priceLabel = formatPriceLabel(event.price);
  const locationParts = [event.venue, event.city && !event.venue.includes(event.city) ? event.city : ''].filter(Boolean);

  return (
    <article className="group flex flex-col gap-4 border-b border-[#E6E2DA] py-5 transition-colors first:border-t sm:flex-row sm:items-start sm:gap-6">
      <div className="flex shrink-0 items-baseline gap-2 sm:w-16 sm:flex-col sm:items-center sm:gap-0 sm:pt-0.5">
        <span className="font-mono text-xs font-medium tracking-wider text-[#5C5852]">
          {day.month}
        </span>
        <span className="font-display text-2xl font-medium tabular-nums leading-none text-[#1C1917] sm:mt-1 sm:text-3xl">
          {day.day}
        </span>
        <span className="text-xs text-[#857F77] sm:mt-1">{day.weekday}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C5852]">
          <span>{event.category}</span>
          <span aria-hidden="true">·</span>
          <span>{event.region}</span>
          {event.age_group && event.age_group !== 'All ages' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{event.age_group}</span>
            </>
          )}
          {priceLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className={priceLabel === 'Free' ? 'font-medium text-[#1B5E3F]' : ''}>
                {priceLabel}
              </span>
            </>
          )}
          {event.recovered && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#1B5E3F]">Recovered feed</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#1C1917]">
          {event.title}
        </h3>

        <p className="mt-1 text-sm text-[#5C5852]">
          <span className="font-mono text-[13px] tabular-nums text-[#1C1917]">{timeLabel}</span>
          <span className="mx-2 text-[#C8C1B4]" aria-hidden="true">
            ·
          </span>
          <span>{locationParts.join(', ') || event.region}</span>
        </p>

        {event.description && (
          <p className="mt-2 line-clamp-2 max-w-prose text-sm leading-relaxed text-[#6E685F]">
            {event.description}
          </p>
        )}

        <p className="mt-2 text-xs text-[#857F77]">Source: {event.source_name}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end sm:pt-1">
        <button
          type="button"
          onClick={() => onToggleSave(event)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove '${event.title}' from my day` : `Add '${event.title}' to my day`}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3F] ${
            isSaved
              ? 'border-[#1B5E3F] bg-[#EDF4F0] text-[#1B5E3F]'
              : 'border-[#D6D0C4] bg-white text-[#1C1917] hover:border-[#1B5E3F] hover:text-[#1B5E3F]'
          }`}
        >
          {isSaved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>In my day</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add to my day</span>
            </>
          )}
        </button>

        {event.source_url && (
          <a
            href={event.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 text-xs font-medium text-[#5C5852] transition-colors hover:text-[#1B5E3F] hover:underline"
          >
            <span>Details</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
};
