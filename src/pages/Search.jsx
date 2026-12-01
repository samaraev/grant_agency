import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutGrid, Map as MapIcon, Search as SearchIcon, X } from 'lucide-react';
import AddressSearch from '@/components/AddressSearch';
import ShortHouseCard from '@/components/ShortHouseCard';
import BuildingsMap from '@/components/BuildingsMap';
import CatalogComparison from '@/components/CatalogComparison';
import LeadForm from '@/components/LeadForm';
import PropertyCard from '@/components/PropertyCard';
import SectionHeading from '@/components/SectionHeading';
import { Skeleton } from '@/components/ui/skeleton';
import { useBuildingList, usePropertyList } from '@/hooks/useBuildings';
import { useLead } from '@/components/LeadProvider';
import { getMetroOptions, matchesMetro, matchesPropertyCategory } from '@/lib/addressFilters';
import { applySeo } from '@/lib/seo';
import { track } from '@/lib/track';
import { t } from '@/lib/i18n';
import { useLang } from '@/components/LanguageProvider';
import { cn } from '@/lib/utils';

const FIELD =
  'h-[44px] w-full min-w-0 border-b border-border bg-transparent px-1 text-[13px] text-foreground focus:border-primary focus:outline-none';
const RANGE = 'grid min-w-0 grid-cols-2 gap-3';

function NumberFilter({ label, value, onChange, min = 0, step = 1 }) {
  return (
    <label className="block min-w-0">
      <span className="eyebrow mb-2 block">{label}</span>
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={FIELD}
      />
    </label>
  );
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { openLead } = useLead();
  const [view, setView] = useState('list');
  const [comparison, setComparison] = useState([]);
  const [compareLimitHit, setCompareLimitHit] = useState(false);
  const { lang } = useLang();

  const q = params.get('q') || '';
  const street = params.get('street') || '';
  const metro = params.get('metro') || '';
  const requestedType = params.get('type') || '';
  const type = ['residential', 'commercial'].includes(requestedType) ? requestedType : '';
  const requestedCatalog = params.get('catalog');
  const catalog =
    requestedCatalog === 'properties' || requestedCatalog === 'buildings'
      ? requestedCatalog
      : 'buildings';
  const rooms = params.get('rooms') || '';
  const availability = params.get('availability') || '';
  const priceMin = params.get('priceMin') || '';
  const priceMax = params.get('priceMax') || '';
  const areaMin = params.get('areaMin') || '';
  const areaMax = params.get('areaMax') || '';
  const floorMin = params.get('floorMin') || '';
  const floorMax = params.get('floorMax') || '';
  const yearMin = params.get('yearMin') || '';
  const yearMax = params.get('yearMax') || '';
  const parkingType = params.get('parkingType') || '';
  const hasLift = params.get('hasLift') === 'true';
  const expertVerified = params.get('expertVerified') === 'true';

  const buildingFilters = useMemo(
    () => ({
      query: q,
      street,
      yearMin: yearMin || undefined,
      yearMax: yearMax || undefined,
      parkingType: parkingType || undefined,
      ...(hasLift ? { hasLift: true } : {}),
      ...(expertVerified ? { expertVerified: true } : {}),
    }),
    [q, street, yearMin, yearMax, parkingType, hasLift, expertVerified]
  );
  const propertyFilters = useMemo(
    () => ({
      query: q,
      street,
      dealType: 'sale',
      availability: availability || undefined,
      rooms: rooms || undefined,
      priceMin: priceMin || undefined,
      priceMax: priceMax || undefined,
      areaMin: areaMin || undefined,
      areaMax: areaMax || undefined,
      floorMin: floorMin || undefined,
      floorMax: floorMax || undefined,
    }),
    [
      q,
      street,
      availability,
      rooms,
      priceMin,
      priceMax,
      areaMin,
      areaMax,
      floorMin,
      floorMax,
    ]
  );

  const { buildings, loading: buildingsLoading, error: buildingsError } = useBuildingList({
    limit: 500,
    filters: buildingFilters,
  });
  const {
    properties,
    loading: propertiesLoading,
    error: propertiesError,
  } = usePropertyList({
    limit: 1000,
    filters: propertyFilters,
    enabled: catalog === 'properties',
  });
  const loading = catalog === 'properties' ? propertiesLoading : buildingsLoading;
  const error = catalog === 'properties' ? propertiesError : buildingsError;

  useEffect(() => {
    return applySeo({ ...t.meta.search, path: '/search' });
  }, [lang]);

  useEffect(() => {
    track(t.track.pageView, { page: 'search' });
  }, []);

  useEffect(() => {
    setComparison([]);
    setCompareLimitHit(false);
  }, [catalog]);

  useEffect(() => {
    const next = new URLSearchParams(params);
    ['district', 'deal', 'group'].forEach((key) => next.delete(key));
    if (!['residential', 'commercial'].includes(next.get('type') || '')) next.delete('type');
    if (next.toString() !== params.toString()) {
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const propertyBuildings = useMemo(
    () => properties.map((property) => property.building).filter(Boolean),
    [properties]
  );
  const sourceBuildings = catalog === 'properties' ? propertyBuildings : buildings;
  const streets = useMemo(
    () => [...new Set(sourceBuildings.map((item) => item.street).filter(Boolean))].sort(),
    [sourceBuildings]
  );
  const metroStations = useMemo(
    () => getMetroOptions(sourceBuildings),
    [sourceBuildings]
  );

  const filteredBuildings = useMemo(() => {
    const query = q.trim().toLowerCase();
    return buildings.filter((item) => {
      const haystack = `${item.address || ''} ${item.street || ''}`.toLowerCase();
      if (query && !haystack.includes(query)) return false;
      if (street && item.street !== street) return false;
      if (!matchesMetro(item, metro)) return false;
      if (!matchesPropertyCategory(item, type)) return false;
      return true;
    });
  }, [buildings, q, street, metro, type]);
  const filteredProperties = useMemo(() => {
    const query = q.trim().toLowerCase();
    return properties.filter((property) => {
      if (property.deal_type !== 'sale') return false;
      const building = property.building || {};
      const haystack = `${building.address || ''} ${building.street || ''}`.toLowerCase();
      if (query && !haystack.includes(query)) return false;
      if (street && building.street !== street) return false;
      if (!matchesMetro(building, metro)) return false;
      if (!matchesPropertyCategory(property, type)) return false;
      return true;
    });
  }, [properties, q, street, metro, type]);
  const mapBuildings = useMemo(() => {
    if (catalog === 'buildings') return filteredBuildings;
    const unique = new Map();
    filteredProperties.forEach((property) => {
      if (property.building?.id) unique.set(property.building.id, property.building);
    });
    return [...unique.values()];
  }, [catalog, filteredBuildings, filteredProperties]);
  const results = catalog === 'properties' ? filteredProperties : filteredBuildings;
  const cardGridClass =
    catalog === 'properties'
      ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const selectCatalog = (value) => {
    const next = new URLSearchParams(params);
    next.set('catalog', value);
    [
      'rooms',
      'availability',
      'priceMin',
      'priceMax',
      'areaMin',
      'areaMax',
      'floorMin',
      'floorMax',
      'yearMin',
      'yearMax',
      'parkingType',
      'hasLift',
      'expertVerified',
    ].forEach((key) => next.delete(key));
    setParams(next, { replace: true });
  };

  const toggleComparison = (item) => {
    setCompareLimitHit(false);
    const compared = comparison.some((entry) => entry.id === item.id);
    if (compared) {
      setComparison((current) => current.filter((entry) => entry.id !== item.id));
    } else if (comparison.length >= 3) {
      setCompareLimitHit(true);
    } else {
      setComparison((current) => [...current, item]);
    }
  };

  const hasFilters = Boolean(
    q ||
      street ||
      metro ||
      type ||
      rooms ||
      availability ||
      priceMin ||
      priceMax ||
      areaMin ||
      areaMax ||
      floorMin ||
      floorMax ||
      yearMin ||
      yearMax ||
      parkingType ||
      hasLift ||
      expertVerified
  );
  const clearFilters = () => setParams({ catalog }, { replace: true });

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
      <SectionHeading
        level={1}
        marker={t.search.marker}
        title={t.search.title}
        subtitle={t.search.subtitle}
      />

      <div className="mt-8 flex flex-wrap border-b border-border" role="tablist" aria-label={t.search.title}>
        {[
          ['buildings', t.search.catalogBuildings],
          ['properties', t.search.catalogProperties],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={catalog === value}
            onClick={() => selectCatalog(value)}
            className={cn(
              'min-h-[44px] border-b-2 px-4 text-[13px] transition-colors',
              catalog === value
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4">
          <AddressSearch
            buildings={buildings}
            size="sm"
            label={t.search.inputLabel}
            placeholder={t.search.inputPlaceholder}
            includeDistrict={false}
          />
        </div>

        <label className="block min-w-0">
          <span className="eyebrow mb-2 block">{t.common.type}</span>
          <select value={type} onChange={(event) => update('type', event.target.value)} className={FIELD}>
            <option value="" className="bg-card text-card-foreground">{t.search.propertyTypeAll}</option>
            {Object.entries(t.search.propertyTypes).map(([value, label]) => (
              <option key={value} value={value} className="bg-card text-card-foreground">{label}</option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="eyebrow mb-2 block">{t.search.street}</span>
          <select value={street} onChange={(event) => update('street', event.target.value)} className={FIELD}>
            <option value="" className="bg-card text-card-foreground">{t.search.streetAll}</option>
            {streets.map((value) => <option key={value} value={value} className="bg-card text-card-foreground">{value}</option>)}
          </select>
        </label>
        <label className="block min-w-0">
          <span className="eyebrow mb-2 block">{t.search.metro}</span>
          <select value={metro} onChange={(event) => update('metro', event.target.value)} className={FIELD}>
            <option value="" className="bg-card text-card-foreground">{t.search.metroAll}</option>
            {metroStations.map((station) => (
              <option key={station} value={station} className="bg-card text-card-foreground">{station}</option>
            ))}
          </select>
        </label>

        <details className="sm:col-span-2 lg:col-span-4">
          <summary className="inline-flex min-h-[40px] cursor-pointer items-center text-[12px] uppercase tracking-[0.14em] text-[#c9b28c]">
            {t.search.advancedFilters}
          </summary>
          {catalog === 'properties' ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block min-w-0">
                <span className="eyebrow mb-2 block">{t.search.rooms}</span>
                <input type="number" min="0" max="20" value={rooms} onChange={(event) => update('rooms', event.target.value)} placeholder={t.search.roomsAll} className={FIELD} />
              </label>
              <label className="block min-w-0">
                <span className="eyebrow mb-2 block">{t.search.availability}</span>
                <select value={availability} onChange={(event) => update('availability', event.target.value)} className={FIELD}>
                  <option value="" className="bg-card text-card-foreground">{t.search.availabilityAll}</option>
                  <option value="reserved" className="bg-card text-card-foreground">{t.search.reserved}</option>
                </select>
              </label>
              <div className={RANGE}>
                <NumberFilter label={t.search.priceMin} value={priceMin} onChange={(value) => update('priceMin', value)} />
                <NumberFilter label={t.search.priceMax} value={priceMax} onChange={(value) => update('priceMax', value)} />
              </div>
              <div className={RANGE}>
                <NumberFilter label={t.search.areaMin} value={areaMin} onChange={(value) => update('areaMin', value)} step={0.1} />
                <NumberFilter label={t.search.areaMax} value={areaMax} onChange={(value) => update('areaMax', value)} step={0.1} />
              </div>
              <div className={RANGE}>
                <NumberFilter label={t.search.floorMin} value={floorMin} onChange={(value) => update('floorMin', value)} />
                <NumberFilter label={t.search.floorMax} value={floorMax} onChange={(value) => update('floorMax', value)} />
              </div>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className={RANGE}>
                <NumberFilter label={t.search.yearMin} value={yearMin} onChange={(value) => update('yearMin', value)} />
                <NumberFilter label={t.search.yearMax} value={yearMax} onChange={(value) => update('yearMax', value)} />
              </div>
              <label className="block min-w-0">
                <span className="eyebrow mb-2 block">{t.search.parking}</span>
                <select value={parkingType} onChange={(event) => update('parkingType', event.target.value)} className={FIELD}>
                  <option value="" className="bg-card text-card-foreground">{t.search.parkingAll}</option>
                  {Object.entries(t.search.parkingTypes).map(([value, label]) => value !== 'unknown' ? (
                    <option key={value} value={value} className="bg-card text-card-foreground">{label}</option>
                  ) : null)}
                </select>
              </label>
              <div className="flex flex-col justify-end gap-3 pb-2">
                <label className="flex min-h-[40px] items-center gap-2 text-[12px] text-foreground">
                  <input type="checkbox" checked={hasLift} onChange={(event) => update('hasLift', event.target.checked ? 'true' : '')} />
                  {t.search.hasLift}
                </label>
                <label className="flex min-h-[40px] items-center gap-2 text-[12px] text-foreground">
                  <input type="checkbox" checked={expertVerified} onChange={(event) => update('expertVerified', event.target.checked ? 'true' : '')} />
                  {t.search.expertVerified}
                </label>
              </div>
            </div>
          )}
        </details>

        <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-4">
          <div className="flex w-full max-w-[280px] border border-border">
            <button
              type="button"
              onClick={() => setView('list')}
              aria-pressed={view === 'list'}
              className={cn(
                'flex min-h-[42px] flex-1 items-center justify-center gap-2 px-3 text-[12px] transition-colors',
                view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              {t.search.listView}
            </button>
            <button
              type="button"
              onClick={() => setView('map')}
              aria-pressed={view === 'map'}
              className={cn(
                'flex min-h-[42px] flex-1 items-center justify-center gap-2 px-3 text-[12px] transition-colors',
                view === 'map' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.search.mapView}
            </button>
          </div>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-[12px] text-[#c9b28c] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t.search.clear}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] uppercase tracking-[0.16em] text-[#778287]">
          {t.search.found}: <span className="text-white">{results.length}</span>
        </p>
        {compareLimitHit ? <p role="status" className="text-[12px] text-[#c9b28c]">{t.search.compareLimit}</p> : null}
      </div>

      <div className="mt-8">
        {loading ? (
          <div className={cardGridClass}>
            {Array.from({ length: catalog === 'properties' ? 6 : 8 }, (_, i) => (
              <div key={i} className="border border-white/10 bg-[#263033]">
                <Skeleton className="aspect-[4/3] w-full bg-white/10" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-2/3 bg-white/10" />
                  <Skeleton className="h-3 w-1/3 bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="border border-white/10 bg-[#263033] p-6 text-[13px] text-[#d7dcde]">
            {error.message}
          </p>
        ) : results.length > 0 ? (
          view === 'list' ? (
            <div className={cardGridClass}>
              {catalog === 'properties'
                ? filteredProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      compared={comparison.some((item) => item.id === property.id)}
                      canCompare={comparison.length < 3}
                      onCompare={toggleComparison}
                    />
                  ))
                : filteredBuildings.map((building) => (
                    <ShortHouseCard
                      key={building.id}
                      building={building}
                      onNavigate={navigate}
                      showExtendedDetails
                    />
                  ))}
            </div>
          ) : (
            <BuildingsMap
              buildings={mapBuildings}
              onContact={(building) =>
                openLead({
                  type: 'buyer_check',
                  address: building.address,
                  building_id: building.id,
                })
              }
            />
          )
        ) : (
          <div className="grid gap-8 border border-white/10 bg-[#263033] p-6 lg:grid-cols-[1fr_1fr] lg:p-10">
            <div>
              <div className="flex h-11 w-11 items-center justify-center border border-white/15">
                <SearchIcon className="h-5 w-5 text-[#c9b28c]" aria-hidden="true" />
              </div>
              <h3 className="mt-5 text-[24px] font-bold text-white">{t.search.emptyTitle}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-[#b0b8bc]">{t.search.emptyText}</p>
              {hasFilters ? (
                <div className="mt-4">
                  <p className="text-[12.5px] text-[#778287]">
                    {t.search.noResults}
                    {q ? ` «${q}»` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 min-h-[40px] border border-white/20 px-4 text-[12px] font-semibold text-white transition-colors hover:border-primary hover:text-primary"
                  >
                    {t.search.clear}
                  </button>
                </div>
              ) : null}
            </div>
            <div className="border-t border-white/10 pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <LeadForm defaultType="general" defaultAddress={q} />
            </div>
          </div>
        )}
      </div>

      {catalog === 'properties' ? (
        <CatalogComparison items={comparison} mode="properties" onRemove={(id) => setComparison((current) => current.filter((item) => item.id !== id))} />
      ) : (
        <CatalogComparison items={comparison} mode="buildings" onRemove={(id) => setComparison((current) => current.filter((item) => item.id !== id))} />
      )}
    </div>
  );
}
