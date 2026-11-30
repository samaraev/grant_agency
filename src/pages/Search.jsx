import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, Map as MapIcon, Search as SearchIcon, X } from 'lucide-react';
import AddressSearch from '@/components/AddressSearch';
import BuildingCard from '@/components/BuildingCard';
import BuildingsMap from '@/components/BuildingsMap';
import LeadForm from '@/components/LeadForm';
import SectionHeading from '@/components/SectionHeading';
import { Skeleton } from '@/components/ui/skeleton';
import { useBuildingList } from '@/hooks/useBuildings';
import { useLead } from '@/components/LeadProvider';
import { getMetroOptions, matchesMetro, matchesPropertyCategory } from '@/lib/addressFilters';
import { applySeo } from '@/lib/seo';
import { track } from '@/lib/track';
import { t } from '@/lib/i18n';
import { useLang } from '@/components/LanguageProvider';
import { cn } from '@/lib/utils';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const { openLead } = useLead();
  const { buildings, loading } = useBuildingList({ limit: 200 });
  const [view, setView] = useState('list');
  const { lang } = useLang();

  const q = params.get('q') || '';
  const street = params.get('street') || '';
  const metro = params.get('metro') || '';
  const type = params.get('type') || '';

  useEffect(() => {
    return applySeo({ ...t.meta.search, path: '/search' });
  }, [lang]);

  useEffect(() => {
    track(t.track.pageView, { page: 'search' });
  }, []);

  useEffect(() => {
    const next = new URLSearchParams(params);
    ['district', 'deal', 'group'].forEach((key) => next.delete(key));
    if (next.toString() !== params.toString()) {
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  const streets = useMemo(
    () => [...new Set(buildings.map((item) => item.street).filter(Boolean))].sort(),
    [buildings]
  );
  const metroStations = useMemo(() => getMetroOptions(buildings), [buildings]);

  const filtered = useMemo(() => {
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

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const hasFilters = Boolean(q || street || metro || type);

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8 lg:py-16">
      <SectionHeading
        level={1}
        marker={t.search.marker}
        title={t.search.title}
        subtitle={t.search.subtitle}
      />

      <div className="mt-10 grid grid-cols-2 items-end gap-x-4 gap-y-5 md:grid-cols-3 lg:flex lg:flex-wrap lg:gap-4">
        <div className="col-span-2 min-w-0 md:col-span-3 lg:col-span-1 lg:min-w-[280px] lg:flex-1">
          <AddressSearch
            buildings={buildings}
            size="sm"
            label={t.search.inputLabel}
            placeholder={t.search.inputPlaceholder}
            includeDistrict={false}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-type" className="eyebrow mb-2 block">
            {t.common.type}
          </label>
          <select
            id="filter-type"
            value={type}
            onChange={(event) => update('type', event.target.value)}
            className="h-[44px] w-full border-b border-border bg-transparent text-[14px] text-foreground focus:border-primary focus:outline-none lg:w-[210px]"
          >
            <option value="" className="bg-card text-card-foreground">
              {t.search.propertyTypeAll}
            </option>
            {Object.entries(t.search.propertyTypes).map(([value, label]) => (
              <option key={value} value={value} className="bg-card text-card-foreground">
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-metro" className="eyebrow mb-2 block">
            {t.search.metro}
          </label>
          <select
            id="filter-metro"
            value={metro}
            onChange={(event) => update('metro', event.target.value)}
            className="h-[44px] w-full border-b border-border bg-transparent text-[14px] text-foreground focus:border-primary focus:outline-none lg:w-[210px]"
          >
            <option value="" className="bg-card text-card-foreground">
              {t.search.metroAll}
            </option>
            {metroStations.map((station) => (
              <option key={station} value={station} className="bg-card text-card-foreground">
                {station}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="filter-street" className="eyebrow mb-2 block">
            {t.common.street}
          </label>
          <select
            id="filter-street"
            value={street}
            onChange={(event) => update('street', event.target.value)}
            className="h-[44px] w-full border-b border-border bg-transparent text-[14px] text-foreground focus:border-primary focus:outline-none lg:w-[190px]"
          >
            <option value="" className="bg-card text-card-foreground">
              {t.search.streetAll}
            </option>
            {streets.map((value) => (
              <option key={value} value={value} className="bg-card text-card-foreground">
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 flex items-center gap-2 md:col-span-1">
          <div className="flex w-full border border-border">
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
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] uppercase tracking-[0.16em] text-[#778287]">
          {t.search.found}: <span className="text-white">{filtered.length}</span>
        </p>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className="flex items-center gap-1.5 text-[12px] text-[#c9b28c] hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            {t.search.clear}
          </button>
        ) : null}
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="border border-white/10 bg-[#263033]">
                <Skeleton className="aspect-[4/3] w-full bg-white/10" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-2/3 bg-white/10" />
                  <Skeleton className="h-3 w-1/3 bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length > 0 ? (
          view === 'list' ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((building) => (
                <BuildingCard key={building.id} building={building} />
              ))}
            </div>
          ) : (
            <BuildingsMap
              buildings={filtered}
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
                    onClick={() => setParams({}, { replace: true })}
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
    </div>
  );
}