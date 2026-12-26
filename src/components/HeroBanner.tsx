import React, { useState } from 'react';
import { ArrowRight, Trees } from 'lucide-react';
import type { FeedSummary } from '../types';

interface HeroBannerProps {
  summary: FeedSummary;
  onInspectSources: () => void;
  onShowRecovered: () => void;
}

const HERO_IMAGE = '/src/assets/images/bay_area_family_hero_1798241592616.jpg';

export const HeroBanner: React.FC<HeroBannerProps> = ({
  summary,
  onInspectSources,
  onShowRecovered,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#E6E2DA] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6">
          <p className="text-xs font-medium tracking-wider text-[#1B5E3F]">
            San Francisco Bay Area Family Guide
          </p>
          <h1 className="font-display mt-3 text-[clamp(2rem,3.6vw,3.1rem)] font-medium leading-[1.1] tracking-tight text-[#1C1917] [text-wrap:balance]">
            Find your next good day out.
          </h1>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-[#5C5852]">
            Kid-friendly museum programs, library storytimes, outdoor trails, and cultural
            festivals—now displayed in true Pacific Time with recovered feeds and cleaner venue
            data.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onInspectSources}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1B5E3F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3F] cursor-pointer"
            >
              <span>Inspect Source Fixes</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onShowRecovered}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#D6D0C4] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3F] cursor-pointer"
            >
              <span>Browse {summary.recovered_events} Recovered Events</span>
            </button>
          </div>
        </div>

        <div className="relative min-h-[240px] lg:col-span-6 lg:h-full">
          {imgFailed ? (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#EDF4F0] to-[#DCE8E0] p-8 text-center">
              <Trees className="h-10 w-10 text-[#1B5E3F]" aria-hidden="true" />
              <p className="mt-3 font-display text-lg text-[#1C1917]">Bay Area Outdoors</p>
            </div>
          ) : (
            <img
              src={HERO_IMAGE}
              alt="Families enjoying a sunny Bay Area redwood meadow overlooking San Francisco and the bay"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 divide-y divide-[#E6E2DA] overflow-hidden rounded-xl border border-[#E6E2DA] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <dt className="text-xs font-medium text-[#5C5852]">Upcoming events</dt>
          <dd className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            <span>{summary.cleaned_events}</span>
            <span className="font-sans text-xs font-normal text-[#1B5E3F]">
              was {summary.original_events}
            </span>
          </dd>
        </div>
        <div className="px-5 py-4">
          <dt className="text-xs font-medium text-[#5C5852]">Mapped with pins</dt>
          <dd className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            <span>{summary.pinned_events}</span>
            <span className="font-sans text-xs font-normal text-[#1B5E3F]">was 14</span>
          </dd>
        </div>
        <div className="px-5 py-4">
          <dt className="text-xs font-medium text-[#5C5852]">Sources patched</dt>
          <dd className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            <span>{summary.fixed_sources}</span>
            <span className="font-sans text-xs font-normal text-[#5C5852]">
              of {summary.sources_total}
            </span>
          </dd>
        </div>
        <div className="px-5 py-4">
          <dt className="text-xs font-medium text-[#5C5852]">Noise filtered</dt>
          <dd className="mt-1 flex items-baseline gap-2 font-mono text-2xl font-medium tabular-nums text-[#1C1917]">
            <span>{summary.noise_removed}</span>
            <span className="font-sans text-xs font-normal text-[#5C5852]">PT time fixed</span>
          </dd>
        </div>
      </dl>
    </section>
  );
};
