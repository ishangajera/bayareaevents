import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { AppView } from '../types';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onRefresh: () => void;
  refreshing: boolean;
  itineraryCount: number;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'events', label: 'Events' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'map', label: 'Map' },
  { id: 'planner', label: 'My Day' },
  { id: 'sources', label: 'Sources' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onRefresh,
  refreshing,
  itineraryCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E6E2DA] bg-[#F9F8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectView('events')}
          className="font-display shrink-0 whitespace-nowrap text-lg font-semibold tracking-tight text-[#1C1917] transition-colors hover:text-[#1B5E3F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B5E3F] sm:text-xl cursor-pointer"
        >
          Bay Area Family Events
        </button>

        <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const label =
              item.id === 'planner' && itineraryCount > 0
                ? `${item.label} (${itineraryCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B5E3F] cursor-pointer ${
                  isActive
                    ? 'text-[#1B5E3F] after:absolute after:inset-x-0 after:-bottom-[19px] after:h-0.5 after:bg-[#1B5E3F]'
                    : 'text-[#5C5852] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#1B5E3F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#144730] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E3F] cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{refreshing ? 'Refreshing' : 'Refresh Feed'}</span>
        </button>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#E6E2DA] px-4 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const label =
            item.id === 'planner' && itineraryCount > 0
              ? `${item.label} (${itineraryCount})`
              : item.label;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#EDF4F0] text-[#1B5E3F]'
                  : 'text-[#5C5852] hover:text-[#1C1917]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
