import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, TrainFront } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useLead } from '@/components/LeadProvider';
import { useBuilding } from '@/hooks/useBuildings';
import { applySeo } from '@/lib/seo';
import { track } from '@/lib/track';
import { t } from '@/lib/i18n';
import { useLang } from '@/components/LanguageProvider';
import HouseContactSection, {
  HOUSE_PRIMARY_BUTTON_CLASS,
} from '@/components/house/HouseContactSection';
import HouseFeaturesSection from '@/components/house/HouseFeaturesSection';
import HouseImageGallery from '@/components/house/HouseImageGallery';
import HousePassportSection from '@/components/house/HousePassportSection';
import HouseTypicalAreasSection from '@/components/house/HouseTypicalAreasSection';
import HouseVideos from '@/components/house/HouseVideos';
import {
  cleanHouseText,
  getHouseFacts,
  getLivingFeatures,
  getTypicalAreas,
  uniqueStrings,
} from '@/lib/houseDetails';

export default function House() {
  const { id } = useParams();
  const { building, apartmentNotes, loading, error } = useBuilding(id);
  const { openLead } = useLead();
  const { lang } = useLang();
  const labels = {
    year: t.common.year,
    floors: t.common.floors,
    entrances: t.common.entrances,
    apartments: t.common.apartments,
    series: t.common.series,
    meters: t.common.meters,
    parking: t.house.parking,
    parkingTypes: t.search.parkingTypes,
    architecture: t.house.architecture,
    wallMaterial: t.house.wallMaterial,
    floorConstruction: t.house.floorConstruction,
    ceilingHeight: t.house.ceilingHeight,
    elevatorCount: t.house.elevatorCount,
    noElevators: t.house.noElevators,
  };
  const buildingDescription = cleanHouseText(building?.description);

  useEffect(() => {
    if (loading || error) return undefined;
    if (!building) {
      const meta = document.createElement('meta');
      meta.name = 'prerender-status-code';
      meta.content = '404';
      document.head.appendChild(meta);
      applySeo({ ...t.meta.notFound, robots: 'noindex, follow', path: `/house/${id}` });
      return () => meta.remove();
    }

    return applySeo({
      title: `${building.address} ${t.meta.house.suffix}`,
      description: buildingDescription || undefined,
      image: building.photos?.[0],
      path: `/house/${building.id}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Place',
        name: building.address,
        description: buildingDescription || undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress: [building.street, building.house_number].filter(Boolean).join(', '),
          addressLocality: building.city || 'Москва',
          addressCountry: 'RU',
        },
        geo:
          building.latitude && building.longitude
            ? {
                '@type': 'GeoCoordinates',
                latitude: building.latitude,
                longitude: building.longitude,
              }
            : undefined,
        photo: uniqueStrings(building.photos),
      },
    });
  }, [building, buildingDescription, loading, error, id, lang]);

  useEffect(() => {
    if (!building) return;
    track(t.track.buildingView, { building_id: building.id, address: building.address });
  }, [building]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-12 lg:px-8">
        <Skeleton className="h-8 w-64 bg-muted" />
        <Skeleton className="mt-6 aspect-[16/9] w-full bg-muted" />
        <Skeleton className="mt-6 h-24 w-full bg-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-20 lg:px-8">
        <h1 role="alert" className="text-3xl font-bold text-foreground">
          {t.house.loadErrorTitle}
        </h1>
        <Link to="/search" className="mt-6 inline-block text-base text-foreground underline underline-offset-4">
          {t.house.backToSearch}
        </Link>
      </div>
    );
  }

  if (!building) {
    return (
      <div className="mx-auto max-w-[1240px] px-5 py-20 lg:px-8">
        <h1 className="text-3xl font-bold text-foreground">{t.house.notFoundTitle}</h1>
        <p className="mt-3 max-w-xl text-base text-foreground">{t.house.notFoundText}</p>
        <button
          type="button"
          onClick={() => openLead({ type: 'general' })}
          className={`${HOUSE_PRIMARY_BUTTON_CLASS} mt-6`}
        >
          {t.search.emptyCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <Link to="/search" className="mt-6 block text-base text-foreground underline underline-offset-4">
          {t.house.backToSearch}
        </Link>
      </div>
    );
  }

  const { keyFacts, passportFacts } = getHouseFacts(building, lang, labels);
  const typicalAreas = getTypicalAreas(apartmentNotes, building.id);
  const livingFeatures = getLivingFeatures(building, buildingDescription, labels, passportFacts);
  const metro = cleanHouseText(building.metro);
  const photos = uniqueStrings(building.photos);
  const floorPlanPhotos = uniqueStrings(building.floor_plan_photos);
  const houseHistory = cleanHouseText(building.history);

  const openHouseLead = (type) => {
    openLead({ type, address: building.address, building_id: building.id });
  };

  return (
    <div className="pb-14">
      <div className="mx-auto max-w-[1240px] px-5 pt-8 lg:px-8 lg:pt-12">
        <Link
          to="/search"
          className="inline-flex items-center gap-2 text-base text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C313E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.house.backToSearch}
        </Link>

        <header className="mt-7">
          <h1 className="break-words text-4xl font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-5xl lg:text-6xl">
            {building.address}
          </h1>
          {metro ? (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-base font-medium text-foreground sm:text-lg">
              <TrainFront className="h-5 w-5 shrink-0 text-foreground" aria-hidden="true" />
              <span>{metro}</span>
            </p>
          ) : null}
        </header>

        {keyFacts.length ? (
          <dl className="mt-7 grid grid-cols-2 gap-3 border-y border-border py-5 sm:grid-cols-3 lg:grid-cols-5">
            {keyFacts.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-sm text-foreground">{label}</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <HouseImageGallery address={building.address} photos={photos} title={t.house.gallery} />

        {buildingDescription ? (
          <section className="mt-12 max-w-4xl">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.editorialTitle}</h2>
            <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-foreground">
              {buildingDescription}
            </p>
          </section>
        ) : null}

        <HousePassportSection facts={passportFacts} />
        <HouseTypicalAreasSection areas={typicalAreas} />
        <HouseFeaturesSection features={livingFeatures} />
        <HouseContactSection onContact={openHouseLead} />

        <HouseVideos videos={building.videos} title={t.house.videoTitle} address={building.address} />
        {houseHistory ? (
          <section className="mt-10">
            <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.historyTitle}</h2>
            <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-foreground">
              {houseHistory}
            </p>
          </section>
        ) : null}
        <HouseImageGallery
          address={building.address}
          photos={floorPlanPhotos}
          title={t.house.floorPlansTitle}
        />
      </div>
    </div>
  );
}
