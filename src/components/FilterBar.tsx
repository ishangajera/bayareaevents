import React from 'react';
import { Search, X } from 'lucide-react';
import type { EventFilters } from '../types';

interface FilterBarProps {
  filters: EventFilters;
  regions: string[];
  categories: string[];
  ages: string[];
  resultCount: number;
  recoveredCount: number;
  onChange: (next: EventFilters) => void;
  onClear: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  regions,
  categories,
  ages,
  resultCount,
  recoveredCount,
  onChange,
  onClear,
}) => {
  const hasActiveFilters =
    filters.region !== 'all' ||
    filters.category !== 'all' ||
    filters.age !== 'all' ||
    filters.price !== 'all' ||
    filters.when !== '30' ||
    filters.specificDate !== '' ||
    filters.search !== '' ||
    filters.onlyRecovered;

  return (
    <div className="rounded-xl border border-[#E6E2DA] bg-white p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="event-search" className="block text-xs font-medium text-[#5C5852]">
            Search
          </label>
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#857F77]"
              aria-hidden="true"
            />
            <input
              id="event-search"
              type="search"
              value={filters.search}
              onChange={(e) => onChange({ ...filters, search: e.target.value })}
              placeholder="Storytime, museum, city, venue..."
              className="h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#857F77] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-region" className="block text-xs font-medium text-[#5C5852]">
            Region
          </label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => onChange({ ...filters, region: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
          >
            <option value="all">All Bay Area</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-[#5C5852]">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-when" className="block text-xs font-medium text-[#5C5852]">
            When
          </label>
          <select
            id="filter-when"
            value={filters.when}
            onChange={(e) =>
              onChange({
                ...filters,
                when: e.target.value as EventFilters['when'],
                specificDate: '',
              })
            }
            className="mt-1 h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
          >
            <option value="7">Next 7 days</option>
            <option value="14">Next 14 days</option>
            <option value="30">Next 30 days</option>
            <option value="90">Next 90 days</option>
            <option value="all">All dates</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-date" className="block text-xs font-medium text-[#5C5852]">
            Specific date
          </label>
          <input
            id="filter-date"
            type="date"
            value={filters.specificDate}
            onChange={(e) => onChange({ ...filters, specificDate: e.target.value })}
            className="mt-1 h-10 w-full rounded-lg border border-[#D6D0C4] bg-[#F9F8F5] px-3 text-sm text-[#1C1917] focus:border-[#1B5E3F] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8E0] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#F2EFE9] p-1">
            <button
              type="button"
              onClick={() => onChange({ ...filters, price: 'all' })}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filters.price === 'all'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#5C5852] hover:text-[#1C1917]'
              }`}
            >
              All prices
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...filters, price: 'free' })}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filters.price === 'free'
                  ? 'bg-white text-[#1B5E3F] shadow-xs'
                  : 'text-[#5C5852] hover:text-[#1C1917]'
              }`}
            >
              Free only
            </button>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...filters, onlyRecovered: !filters.onlyRecovered })}
            aria-pressed={filters.onlyRecovered}
            className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              filters.onlyRecovered
                ? 'border-[#1B5E3F] bg-[#EDF4F0] text-[#1B5E3F]'
                : 'border-[#D6D0C4] bg-white text-[#5C5852] hover:border-[#1B5E3F] hover:text-[#1C1917]'
            }`}
          >
            Recovered feeds only ({recoveredCount})
          </button>

          <select
            aria-label="Filter by age group"
            value={filters.age}
            onChange={(e) => onChange({ ...filters, age: e.target.value })}
            className="h-8 rounded-lg border border-[#D6D0C4] bg-white px-2.5 text-xs font-medium text-[#5C5852] focus:border-[#1B5E3F] focus:outline-none"
          >
            <option value="all">All ages</option>
            {ages.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono text-xs tabular-nums text-[#5C5852]">
            {resultCount} {resultCount === 1 ? 'event' : 'events'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#1B5E3F] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
