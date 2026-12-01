import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIconUrl from 'leaflet/dist/images/marker-icon.png';
import markerIcon2xUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import ShortHouseCard from '@/components/ShortHouseCard';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const DEFAULT_CENTER = [55.72856, 37.57656];
const markerIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIcon2xUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function hasCoordinates(building) {
  const latitude = Number(building.latitude);
  const longitude = Number(building.longitude);
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export default function BuildingsMap({
  buildings = [],
  onContact,
  className = '',
  height = 'h-[420px] lg:h-[540px]',
  compactPopups = false,
}) {
  const [selected, setSelected] = useState(buildings[0] || null);
  const navigate = useNavigate();
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markers = useRef(null);
  const popupRoots = useRef(new Map());
  const mappedBuildings = useMemo(() => buildings.filter(hasCoordinates), [buildings]);

  useEffect(() => {
    if (!mapContainer.current || map.current) return undefined;
    const instance = L.map(mapContainer.current, { scrollWheelZoom: false }).setView(DEFAULT_CENTER, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(instance);
    markers.current = L.featureGroup().addTo(instance);
    map.current = instance;

    return () => {
      popupRoots.current.forEach((root) => root.unmount());
      popupRoots.current.clear();
      instance.remove();
      map.current = null;
      markers.current = null;
    };
  }, []);

  useEffect(() => {
    setSelected((current) => buildings.find((building) => building.id === current?.id) || buildings[0] || null);
  }, [buildings]);

  useEffect(() => {
    if (!map.current || !markers.current) return;
    popupRoots.current.forEach((root) => root.unmount());
    popupRoots.current.clear();
    markers.current.clearLayers();
    mappedBuildings.forEach((building) => {
      const marker = L.marker([Number(building.latitude), Number(building.longitude)], { icon: markerIcon });
      if (compactPopups) {
        const popupContent = document.createElement('div');
        marker.bindPopup(popupContent, { maxWidth: 360, minWidth: 300 });
        marker.on('popupopen', () => {
          if (popupRoots.current.has(building.id)) return;
          const root = createRoot(popupContent);
          popupRoots.current.set(building.id, root);
          flushSync(() => {
            root.render(
              <ShortHouseCard
                building={building}
                onNavigate={navigate}
                variant="popup"
              />
            );
          });
          marker.getPopup()?.update();
        });
        marker.on('popupclose', () => {
          const root = popupRoots.current.get(building.id);
          if (!root) return;
          root.unmount();
          popupRoots.current.delete(building.id);
        });
      } else {
        const tooltip = document.createElement('span');
        tooltip.textContent = building.address;
        marker.bindTooltip(tooltip);
        marker.on('click', () => setSelected(building));
      }
      marker.addTo(markers.current);
    });

    if (mappedBuildings.length > 1) {
      map.current.fitBounds(markers.current.getBounds(), { padding: [28, 28], maxZoom: 15 });
    } else if (mappedBuildings.length === 1) {
      map.current.setView(
        [Number(mappedBuildings[0].latitude), Number(mappedBuildings[0].longitude)],
        15
      );
    } else {
      map.current.setView(DEFAULT_CENTER, 13);
    }
  }, [compactPopups, mappedBuildings, navigate]);

  return (
    <div className={cn(compactPopups ? 'w-full' : 'grid gap-6 lg:grid-cols-[1fr_360px]', className)}>
      <div className={cn('relative overflow-hidden border border-white/10 bg-[#1f272b]', height)}>
        <div ref={mapContainer} className="h-full w-full" aria-label={t.home.map.title} />
        {mappedBuildings.length === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-[#1a2025]/15 p-4">
            <p className="bg-[#1a2025]/90 px-4 py-2 text-center text-[12px] text-white">
              {t.search.noCoordinates}
            </p>
          </div>
        ) : null}
      </div>

      {!compactPopups && <aside className="flex flex-col border border-white/10 bg-[#263033]">
        {selected && buildings.length > 1 ? (
          <div className="border-b border-white/10 p-4">
            <label htmlFor="building-map-selection" className="sr-only">
              {t.home.map.selectBuilding}
            </label>
            <select
              id="building-map-selection"
              value={selected.id}
              onChange={(event) => {
                const next = buildings.find((building) => building.id === event.target.value);
                if (next) setSelected(next);
              }}
              className="min-h-11 w-full border border-white/15 bg-[#1f272b] px-3 text-[13px] text-white"
            >
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.address}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {selected ? (
          <>
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1f272b]">
              {selected.photos?.[0] ? (
                <Image
                  src={selected.photos[0]}
                  alt={`${t.common.photoAlt} ${selected.address}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : null}
              {selected.district ? (
                <span className="absolute bottom-0 left-0 bg-[#1a2025]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#c9b28c]">
                  {selected.district}
                </span>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-[20px] font-bold leading-snug text-white">{selected.address}</h3>
              <p className="mt-2 text-[12px] uppercase tracking-[0.14em] text-[#778287]">
                {selected.year_built ? `${selected.year_built} · ` : ''}
                {selected.floors ? `${selected.floors} ${t.common.floorShort} · ` : ''}
                {selected.series_or_type || ''}
              </p>

              {selected.videos?.[0] ? (
                <div className="mt-4 border border-white/10 bg-[#1f272b]">
                  <video
                    src={selected.videos[0]}
                    controls
                    preload="none"
                    playsInline
                    className="aspect-video w-full bg-black object-cover"
                  >
                    {t.house.videoTitle}
                  </video>
                </div>
              ) : null}

              <div className="mt-5 flex flex-col gap-2">
                {onContact ? (
                  <button
                    type="button"
                    onClick={() => onContact(selected)}
                    className="flex min-h-[40px] items-center justify-center gap-2 bg-[#c8102e] px-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#a80d26]"
                  >
                    {t.home.map.contactAbout}
                  </button>
                ) : null}
                <Link
                  to={`/house/${selected.id}`}
                  className="flex min-h-[44px] items-center justify-center gap-2 border border-white/15 px-4 text-[13px] font-medium text-white transition-colors hover:border-[#c9b28c] hover:text-[#c9b28c]"
                >
                  {t.home.map.openHouse}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-[#8f9a9f]">
            {t.search.noResults}
          </div>
        )}
      </aside>}
    </div>
  );
}
