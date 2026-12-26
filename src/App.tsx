import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { HeroBanner } from './components/HeroBanner';
import { FilterBar } from './components/FilterBar';
import { EventCard } from './components/EventCard';
import { CalendarView } from './components/CalendarView';
import { MapView } from './components/MapView';
import { PlannerView } from './components/PlannerView';
import { SourcesDiagnosticsView } from './components/SourcesDiagnosticsView';
import type {
  AppView,
  EventFilters,
  FamilyEvent,
  FeedPayload,
  LiveProbeResult,
  PersonalSource,
} from './types';
import { filterEvents } from './utils/eventUtils';

const INITIAL_FILTERS: EventFilters = {
  region: 'all',
  category: 'all',
  age: 'all',
  when: '30',
  price: 'all',
  specificDate: '',
  search: '',
  onlyRecovered: false,
};

const STORAGE_ITINERARY = 'ba-family-itinerary-v2';
const STORAGE_SOURCES = 'ba-family-personal-sources-v2';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('events');
  const [feed, setFeed] = useState<FeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EventFilters>(INITIAL_FILTERS);
  const [showLimit, setShowLimit] = useState(40);

  const [itinerary, setItinerary] = useState<FamilyEvent[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ITINERARY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [personalSources, setPersonalSources] = useState<PersonalSource[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SOURCES);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/events', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load events feed (HTTP ${res.status})`);
      const data: FeedPayload = await res.json();
      setFeed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFeed(false);
  }, [loadFeed]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ITINERARY, JSON.stringify(itinerary));
    } catch {
      // ignore storage quota errors
    }
  }, [itinerary]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SOURCES, JSON.stringify(personalSources));
    } catch {
      // ignore storage quota errors
    }
  }, [personalSources]);

  const savedIds = useMemo(() => new Set(itinerary.map((e) => e.id)), [itinerary]);

  const toggleSave = useCallback((event: FamilyEvent) => {
    setItinerary((prev) => {
      if (prev.some((e) => e.id === event.id)) {
        return prev.filter((e) => e.id !== event.id);
      }
      return [...prev, event];
    });
  }, []);

  const moveItineraryItem = useCallback((index: number, delta: number) => {
    setItinerary((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const removeItineraryItem = useCallback((id: string) => {
    setItinerary((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const addPersonalSource = useCallback(
    (name: string, url: string, probe?: LiveProbeResult) => {
      setPersonalSources((prev) => [
        {
          id: `${Date.now()}`,
          name,
          url,
          added_at: new Date().toISOString(),
          last_probe: probe,
        },
        ...prev,
      ]);
    },
    []
  );

  const removePersonalSource = useCallback((id: string) => {
    setPersonalSources((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const facets = useMemo(() => {
    const events = feed?.events || [];
    const regions = Array.from(new Set(events.map((e) => e.region).filter(Boolean))).sort();
    const categories = Array.from(new Set(events.map((e) => e.category).filter(Boolean))).sort();
    const ages = Array.from(
      new Set(events.map((e) => e.age_group).filter((a) => a && a !== 'All ages'))
    ).sort();
    const recoveredCount = events.filter((e) => e.recovered).length;
    return { regions, categories, ages, recoveredCount };
  }, [feed]);

  const filteredEvents = useMemo(() => {
    if (!feed) return [];
    // Anchor default window to Dec 25, 2026 so snapshots stay aligned with feed window
    return filterEvents(feed.events, filters, new Date());
  }, [feed, filters]);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, showLimit),
    [filteredEvents, showLimit]
  );

  const handleFilterChange = (next: EventFilters) => {
    setFilters(next);
    setShowLimit(40);
  };

  return (
    <div className="min-h-screen bg-[#F9F8F5] text-[#1C1917]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onRefresh={() => loadFeed(true)}
        refreshing={refreshing}
        itineraryCount={itinerary.length}
      />

      <main className="pb-16">
        {loading && (
          <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 lg:px-8">
            <p className="text-sm text-[#5C5852]">Loading Bay Area family events...</p>
          </div>
        )}

        {!loading && error && (
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-[#E6C5C5] bg-white p-6 text-center">
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                Could not load events
              </h2>
              <p className="mt-2 text-sm text-[#991B1B]">{error}</p>
              <button
                type="button"
                onClick={() => loadFeed(false)}
                className="mt-4 rounded-lg bg-[#1B5E3F] px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {!loading && !error && feed && (
          <>
            {activeView === 'events' && (
              <HeroBanner
                summary={feed.summary}
                onInspectSources={() => setActiveView('sources')}
                onShowRecovered={() => {
                  setFilters({ ...INITIAL_FILTERS, onlyRecovered: true, when: 'all' });
                  setShowLimit(40);
                }}
              />
            )}

            <div
              className={`mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 ${
                activeView === 'events' ? 'pt-2' : 'pt-8'
              }`}
            >
              {activeView !== 'planner' && activeView !== 'sources' && (
                <FilterBar
                  filters={filters}
                  regions={facets.regions}
                  categories={facets.categories}
                  ages={facets.ages}
                  resultCount={filteredEvents.length}
                  recoveredCount={facets.recoveredCount}
                  onChange={handleFilterChange}
                  onClear={() => handleFilterChange(INITIAL_FILTERS)}
                />
              )}

              <div className={activeView !== 'planner' && activeView !== 'sources' ? 'mt-6' : ''}>
                {activeView === 'events' && (
                  <section aria-label="Upcoming events">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
                      <h2 className="font-display text-2xl font-medium text-[#1C1917]">
                        Upcoming events
                      </h2>
                      <p className="text-xs text-[#5C5852]">
                        All times shown in Pacific Time (America/Los_Angeles)
                      </p>
                    </div>

                    {filteredEvents.length === 0 ? (
                      <div className="rounded-xl border border-[#E6E2DA] bg-white px-6 py-14 text-center">
                        <h3 className="font-display text-xl font-medium text-[#1C1917]">
                          No matching events
                        </h3>
                        <p className="mt-2 text-sm text-[#5C5852]">
                          Try widening your date window, removing the price toggle, or clearing
                          filters.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleFilterChange(INITIAL_FILTERS)}
                          className="mt-5 rounded-lg bg-[#1B5E3F] px-4 py-2 text-sm font-medium text-white cursor-pointer"
                        >
                          Clear filters
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#E6E2DA] bg-white px-5 sm:px-6">
                        {visibleEvents.map((ev) => (
                          <EventCard
                            key={ev.id}
                            event={ev}
                            isSaved={savedIds.has(ev.id)}
                            onToggleSave={toggleSave}
                          />
                        ))}
                        {filteredEvents.length > visibleEvents.length && (
                          <div className="py-5 text-center">
                            <button
                              type="button"
                              onClick={() => setShowLimit((n) => n + 40)}
                              className="rounded-lg border border-[#D6D0C4] bg-white px-5 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1B5E3F] hover:text-[#1B5E3F] cursor-pointer"
                            >
                              Show more events ({filteredEvents.length - visibleEvents.length}{' '}
                              remaining)
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {activeView === 'calendar' && (
                  <CalendarView
                    events={filteredEvents}
                    savedIds={savedIds}
                    onToggleSave={toggleSave}
                  />
                )}

                {activeView === 'map' && (
                  <MapView
                    events={filteredEvents}
                    savedIds={savedIds}
                    onToggleSave={toggleSave}
                  />
                )}

                {activeView === 'planner' && (
                  <PlannerView
                    itinerary={itinerary}
                    onMove={moveItineraryItem}
                    onRemove={removeItineraryItem}
                    onClear={() => setItinerary([])}
                    onBrowseEvents={() => setActiveView('events')}
                  />
                )}

                {activeView === 'sources' && (
                  <SourcesDiagnosticsView
                    sources={feed.source_status}
                    summary={feed.summary}
                    personalSources={personalSources}
                    onAddPersonalSource={addPersonalSource}
                    onRemovePersonalSource={removePersonalSource}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-[#E6E2DA] bg-white/60 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#5C5852] sm:px-6 lg:px-8">
          <p>Bay Area Family Events · Event details can change—confirm with organizers before visiting.</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('sources')}
              className="hover:text-[#1B5E3F] hover:underline cursor-pointer"
            >
              Source health audit
            </button>
            <a
              href="/api/export/sources"
              download="sources-fixed.json"
              className="hover:text-[#1B5E3F] hover:underline"
            >
              Export sources.json
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
