import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin, TrainFront } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useLead } from '@/components/LeadProvider';
import { useBuilding } from '@/hooks/useBuildings';
import { isPublicCopyAllowed } from '@/lib/publicListings';
import { applySeo } from '@/lib/seo';
import { track } from '@/lib/track';
import { t } from '@/lib/i18n';
import { useLang } from '@/components/LanguageProvider';

const PLACEHOLDER_TEXT =
  /^(?:[-—–]|n\/a|unknown|not available|no data|нет данных|не указано|неизвестно|не подтверждено|нет информации)$/iu;

const ELEVATOR_TYPES = {
  passenger: { ru: 'пассажирский', en: 'passenger' },
  passenger_lift: { ru: 'пассажирский', en: 'passenger' },
  freight: { ru: 'грузовой', en: 'freight' },
  freight_lift: { ru: 'грузовой', en: 'freight' },
  combined: { ru: 'совмещённый', en: 'combined' },
};

const FLOOR_CONSTRUCTION_TYPES = {
  reinforced_concrete: { ru: 'ж/б', en: 'reinforced concrete' },
  rc: { ru: 'ж/б', en: 'reinforced concrete' },
  wooden: { ru: 'деревянные', en: 'wooden' },
  mixed: { ru: 'смешанные', en: 'mixed' },
  other: { ru: 'другие', en: 'other' },
};

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-12 items-center justify-center gap-2 bg-[#7C313E] px-5 text-base font-semibold text-white transition-colors hover:bg-[#692833] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C313E] focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function cleanText(value) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return text && !PLACEHOLDER_TEXT.test(text) ? text : '';
}

function publicText(value) {
  const text = cleanText(value);
  return text && isPublicCopyAllowed(text) ? text : '';
}

function numericValue(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function formatNumber(value, lang) {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(value);
}

function formatFloorConstruction(value, lang) {
  const text = cleanText(value);
  const key = text.toLowerCase().replace(/[\s-]+/g, '_');
  return FLOOR_CONSTRUCTION_TYPES[key]?.[lang] || text;
}

function uniqueStrings(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(cleanText).filter(Boolean))];
}

function getElevatorValue(building, lang, labels) {
  const elevatorCountIsConfirmed =
    building.elevator_count !== undefined &&
    building.elevator_count !== null &&
    building.elevator_count !== '';
  if (
    building.has_lift === false ||
    (elevatorCountIsConfirmed && Number(building.elevator_count) === 0)
  ) {
    return labels.noElevators;
  }

  const elevatorEntries = Array.isArray(building.elevators) && building.elevators.length
    ? building.elevators
    : [{ count: building.elevator_count, type: building.elevator_type }];

  const details = elevatorEntries
    .map((elevator) => {
      if (!elevator || typeof elevator !== 'object') return '';
      const count = numericValue(elevator.count ?? elevator.elevator_count);
      const rawType = cleanText(elevator.type ?? elevator.elevator_type);
      const typeKey = rawType.toLowerCase().replace(/[\s-]+/g, '_');
      const type = ELEVATOR_TYPES[typeKey]?.[lang] || rawType;
      if (count && type) return `${type}: ${formatNumber(count, lang)}`;
      if (type) return type;
      if (count) return formatNumber(count, lang);
      return '';
    })
    .filter(Boolean);

  return [...new Set(details)].join('; ');
}

function getHouseFacts(building, lang, labels) {
  const floorConstruction = formatFloorConstruction(
    building.floor_construction || building.floor_type || building.slab_type,
    lang
  );
  const ceilingHeight = numericValue(building.ceilings);
  const year = numericValue(building.year_built);
  const floors = numericValue(building.floors);
  const parkingType = cleanText(building.parking_type);
  const parking = parkingType && parkingType !== 'unknown'
    ? labels.parkingTypes[parkingType] || ''
    : '';
  const elevatorValue = getElevatorValue(building, lang, labels);

  const passportFacts = [
    { label: labels.year, value: year ? formatNumber(year, lang) : '' },
    { label: labels.floors, value: floors ? formatNumber(floors, lang) : '' },
    { label: labels.series, value: cleanText(building.series_or_type) },
    { label: labels.wallMaterial, value: cleanText(building.wall_material) },
    {
      label: labels.entrances,
      value: numericValue(building.entrances)
        ? formatNumber(numericValue(building.entrances), lang)
        : '',
    },
    {
      label: labels.apartments,
      value: numericValue(building.apartments_count)
        ? formatNumber(numericValue(building.apartments_count), lang)
        : '',
    },
    {
      label: labels.ceilingHeight,
      value: ceilingHeight ? `${formatNumber(ceilingHeight, lang)} ${labels.meters}` : '',
    },
    { label: labels.floorConstruction, value: floorConstruction },
    { label: labels.elevatorCount, value: elevatorValue },
    { label: labels.architecture, value: cleanText(building.architectural_style) },
    { label: labels.parking, value: parking },
  ].filter((fact) => fact.value);

  const keyFacts = [
    { label: labels.year, value: year ? formatNumber(year, lang) : '' },
    { label: labels.floors, value: floors ? formatNumber(floors, lang) : '' },
    {
      label: labels.ceilingHeight,
      value: ceilingHeight ? `${formatNumber(ceilingHeight, lang)} ${labels.meters}` : '',
    },
    { label: labels.floorConstruction, value: floorConstruction },
    { label: labels.elevatorCount, value: elevatorValue },
  ].filter((fact) => fact.value);

  return { keyFacts, passportFacts };
}

function getTypicalAreas(apartmentNotes) {
  if (!Array.isArray(apartmentNotes)) return [];
  return apartmentNotes
    .map((note) => ({
      id: note.id,
      layout: publicText(note.layout_type),
      area: publicText(note.area_range),
    }))
    .filter((note) => note.layout && note.area)
    .sort((a, b) => a.layout.localeCompare(b.layout, undefined, { numeric: true }));
}

function getLivingFeatures(building, description, labels) {
  const descriptionText = description.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const parkingType = cleanText(building.parking_type);
  const parkingLabel = parkingType && parkingType !== 'unknown'
    ? labels.parkingTypes[parkingType]
    : '';
  const candidates = [
    ...(Array.isArray(building.features) ? building.features : []),
    ...(Array.isArray(building.amenities) ? building.amenities : []),
    parkingLabel ? `${labels.parking}: ${parkingLabel}` : '',
  ]
    .map(publicText)
    .filter(Boolean);

  const seen = new Set();
  return candidates.filter((feature) => {
    const normalized = feature.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
    if (seen.has(normalized) || normalized === descriptionText) return false;
    if (normalized.length >= 12 && descriptionText.includes(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function HouseImageGallery({ address, photos, title }) {
  const [failedPhotos, setFailedPhotos] = useState([]);
  const [activePhoto, setActivePhoto] = useState(0);
  const visiblePhotos = uniqueStrings(photos).filter((photo) => !failedPhotos.includes(photo));
  const currentPhoto = visiblePhotos[activePhoto] || visiblePhotos[0];

  if (!currentPhoto) return null;

  const markFailed = (photo) => {
    setFailedPhotos((current) => current.includes(photo) ? current : [...current, photo]);
  };

  return (
    <section className="mt-10" aria-label={title}>
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_180px]">
        <div className="aspect-[16/10] w-full overflow-hidden border border-border bg-muted">
          <img
            src={currentPhoto}
            alt={`${address} — ${title.toLocaleLowerCase()}`}
            className="h-full w-full object-cover"
            onError={() => markFailed(currentPhoto)}
          />
        </div>
        {visiblePhotos.length > 1 ? (
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-1">
            {visiblePhotos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                onClick={() => setActivePhoto(index)}
                className={`aspect-[4/3] overflow-hidden border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C313E] ${
                  photo === currentPhoto ? 'border-[#7C313E]' : 'border-border hover:border-foreground/30'
                }`}
                aria-label={`${title} ${index + 1}`}
                aria-pressed={photo === currentPhoto}
              >
                <img
                  src={photo}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                  onError={() => markFailed(photo)}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function HouseVideos({ videos, title, address }) {
  const [failedVideos, setFailedVideos] = useState([]);
  const availableVideos = uniqueStrings(videos).filter((video) => !failedVideos.includes(video));

  if (!availableVideos.length) return null;

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <div className="mt-4 grid gap-4">
        {availableVideos.map((video) => (
          <video
            key={video}
            src={video}
            controls
            preload="none"
            playsInline
            className="aspect-video w-full border border-white/10 bg-black"
            aria-label={`${title}: ${address}`}
            onError={() => setFailedVideos((current) => current.includes(video) ? current : [...current, video])}
          >
            {title}
          </video>
        ))}
      </div>
    </section>
  );
}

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
  const buildingDescription = publicText(building?.description);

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
        <h1 role="alert" className="text-3xl font-bold text-foreground">{t.house.loadErrorTitle}</h1>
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
          className={`${PRIMARY_BUTTON_CLASS} mt-6`}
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
  const typicalAreas = getTypicalAreas(apartmentNotes);
  const livingFeatures = getLivingFeatures(building, buildingDescription, labels);
  const district = cleanText(building.district);
  const metro = publicText(building.metro);
  const photos = uniqueStrings(building.photos);
  const floorPlanPhotos = uniqueStrings(building.floor_plan_photos);
  const houseHistory = publicText(building.history);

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
          {district ? (
            <p className="flex items-center gap-2 text-base text-foreground">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              {district}
            </p>
          ) : null}
          <h1 className="mt-3 break-words text-4xl font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-5xl lg:text-6xl">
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
            {keyFacts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-sm text-foreground">{fact.label}</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <HouseImageGallery
          key={`${building.id}-photos`}
          address={building.address}
          photos={photos}
          title={t.house.gallery}
        />

        <div className="mt-12 max-w-4xl">
          {buildingDescription ? (
            <section>
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.editorialTitle}</h2>
              <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-foreground">
                {buildingDescription}
              </p>
            </section>
          ) : null}

          {passportFacts.length ? (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.characteristics}</h2>
              <dl className="mt-5 grid gap-x-10 sm:grid-cols-2">
                {passportFacts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-baseline justify-between gap-5 border-b border-border py-4"
                  >
                    <dt className="text-base text-foreground">{fact.label}</dt>
                    <dd className="text-right text-base font-medium text-foreground">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {typicalAreas.length ? (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.layoutTitle}</h2>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {typicalAreas.map((note) => (
                  <div key={note.id || `${note.layout}-${note.area}`} className="border border-border p-4">
                    <dt className="text-base font-semibold text-foreground">{note.layout}</dt>
                    <dd className="mt-1 text-base text-foreground">{note.area}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-base leading-relaxed text-foreground">
                {t.house.typicalAreasNote}
              </p>
            </section>
          ) : null}

          {livingFeatures.length ? (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.featuresTitle}</h2>
              <ul className="mt-5 divide-y divide-border border-y border-border">
                {livingFeatures.map((feature) => (
                  <li key={feature} className="py-4 text-lg leading-relaxed text-foreground">
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {houseHistory ? (
            <section className="mt-12">
              <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.historyTitle}</h2>
              <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-foreground">
                {houseHistory}
              </p>
            </section>
          ) : null}

          {floorPlanPhotos.length ? (
            <HouseImageGallery
              key={`${building.id}-floor-plans`}
              address={building.address}
              photos={floorPlanPhotos}
              title={t.house.floorPlansTitle}
            />
          ) : null}

          <HouseVideos videos={building.videos} title={t.house.videoTitle} address={building.address} />
        </div>

        <section className="mt-14 border-t border-border pt-10">
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.contactTitle}</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => openHouseLead('owner_sell')} className={PRIMARY_BUTTON_CLASS}>
              {t.house.sellApartment}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => openHouseLead('buyer_buy')} className={PRIMARY_BUTTON_CLASS}>
              {t.house.buyInHouse}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => openHouseLead('general')}
            className={`${PRIMARY_BUTTON_CLASS} mt-3 w-full`}
          >
            {t.house.contactUs}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      </div>
    </div>
  );
}
