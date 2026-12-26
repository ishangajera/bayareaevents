import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { FamilyEvent } from '../types';
import { formatEventFullDate, formatEventTimeRange } from '../utils/eventUtils';

interface MapViewProps {
  events: FamilyEvent[];
  savedIds: Set<string>;
  onToggleSave: (event: FamilyEvent) => void;
}

export const MapView: React.FC<MapViewProps> = ({ events, savedIds, onToggleSave }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const saveRef = useRef(onToggleSave);
  saveRef.current = onToggleSave;

  const mappable = events.filter(
    (e) =>
      e.lat != null &&
      e.lon != null &&
      Number.isFinite(e.lat) &&
      Number.isFinite(e.lon) &&
      (e.lat !== 0 || e.lon !== 0)
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [37.62, -122.15],
      zoom: 10,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const coordCount = new Map<string, number>();
    const boundsPoints: L.LatLngExpression[] = [];

    for (const ev of mappable) {
      const baseKey = `${ev.lat!.toFixed(4)},${ev.lon!.toFixed(4)}`;
      const seenIdx = coordCount.get(baseKey) || 0;
      coordCount.set(baseKey, seenIdx + 1);
      // Slight spiral offset when multiple events share an exact venue pin
      const angle = seenIdx * 2.39996;
      const radius = seenIdx === 0 ? 0 : 0.0022 * Math.sqrt(seenIdx);
      const lat = ev.lat! + Math.sin(angle) * radius;
      const lon = ev.lon! + Math.cos(angle) * radius;
      boundsPoints.push([lat, lon]);

      const marker = L.circleMarker([lat, lon], {
        radius: ev.recovered ? 7 : 6,
        color: '#ffffff',
        weight: 1.5,
        fillColor: ev.recovered ? '#1B5E3F' : '#2C4A3E',
        fillOpacity: 0.9,
      });

      const popupEl = document.createElement('div');
      popupEl.style.maxWidth = '240px';
      const title = document.createElement('div');
      title.style.fontWeight = '600';
      title.style.color = '#1C1917';
      title.style.fontSize = '13px';
      title.textContent = ev.title;

      const meta = document.createElement('div');
      meta.style.marginTop = '4px';
      meta.style.fontSize = '12px';
      meta.style.color = '#5C5852';
      meta.textContent = `${formatEventFullDate(ev.start)} · ${formatEventTimeRange(ev)}`;

      const venue = document.createElement('div');
      venue.style.marginTop = '2px';
      venue.style.fontSize = '12px';
      venue.style.color = '#5C5852';
      venue.textContent = ev.venue;

      const actions = document.createElement('div');
      actions.style.marginTop = '8px';
      actions.style.display = 'flex';
      actions.style.gap = '10px';
      actions.style.alignItems = 'center';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = savedIds.has(ev.id) ? 'In my day' : 'Add to my day';
      btn.style.fontSize = '12px';
      btn.style.fontWeight = '500';
      btn.style.color = '#1B5E3F';
      btn.style.background = 'none';
      btn.style.border = 'none';
      btn.style.padding = '0';
      btn.style.cursor = 'pointer';
      btn.onclick = () => saveRef.current(ev);
      actions.appendChild(btn);

      if (ev.source_url) {
        const link = document.createElement('a');
        link.href = ev.source_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Details ↗';
        link.style.fontSize = '12px';
        link.style.color = '#5C5852';
        actions.appendChild(link);
      }

      popupEl.appendChild(title);
      popupEl.appendChild(meta);
      popupEl.appendChild(venue);
      popupEl.appendChild(actions);

      marker.bindPopup(popupEl);
      marker.addTo(layer);
    }

    if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [32, 32], maxZoom: 12 });
    }
    setTimeout(() => map.invalidateSize(), 120);
  }, [mappable, savedIds]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E6E2DA] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E2DA] px-5 py-3">
        <div>
          <h2 className="font-display text-lg font-medium text-[#1C1917]">Bay Area Event Map</h2>
          <p className="text-xs text-[#5C5852]">
            Showing <span className="font-mono tabular-nums">{mappable.length}</span> pinned
            events out of <span className="font-mono tabular-nums">{events.length}</span> filtered
            results (original app mapped only 14 total).
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#5C5852]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1B5E3F]" aria-hidden="true" />
            Recovered feed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2C4A3E]" aria-hidden="true" />
            Existing feed
          </span>
        </div>
      </div>
      <div
        ref={containerRef}
        data-testid="events-map"
        className="h-[520px] w-full bg-[#EDF2EE]"
      />
    </div>
  );
};
