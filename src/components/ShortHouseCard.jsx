import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function textValue(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const text = value.trim();
  return ['—', '-', 'n/a', 'unknown', 'not available', 'нет данных', 'неизвестно', 'не указано']
    .includes(text.toLowerCase())
    ? null
    : text;
}

function positiveNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function nonNegativeNumber(value) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && !value.trim())
  ) {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function HousePhoto({ building, src }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={t.shortHouseCard.noPhoto}
        className="flex h-full w-full items-center justify-center bg-[#30383b] text-[#8f9a9f]"
      >
        <Building2 className="h-10 w-10" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${t.common.photoAlt} ${building.address}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
    />
  );
}

export default function ShortHouseCard({
  building,
  onNavigate,
  variant = 'grid',
}) {
  const cardCopy = t.shortHouseCard;
  const photo = Array.isArray(building.photos)
    ? building.photos.find((item) => typeof item === 'string' && item.trim())?.trim()
    : null;
  const metro = textValue(building.metro);
  const year = positiveNumber(building.year_built);
  const floors = positiveNumber(building.floors);
  const ceilings = positiveNumber(building.ceilings);
  const explicitConstruction =
    textValue(building.floor_construction) ||
    textValue(building.floor_type) ||
    textValue(building.slab_type);
  const elevatorCount = nonNegativeNumber(building.elevator_count);
  const elevatorType = textValue(building.elevator_type);
  const elevatorEntries = Array.isArray(building.elevators)
    ? building.elevators.filter((item) => item && typeof item === 'object')
    : [];
  const structuredElevators = elevatorEntries
    .map((elevator) => {
      const count = nonNegativeNumber(elevator.count ?? elevator.elevator_count);
      const type = textValue(elevator.type ?? elevator.elevator_type);
      return {
        count,
        type,
        value: count > 0 && type ? `${type}: ${count}` : type || (count > 0 ? String(count) : null),
        conflict: count === 0 && Boolean(type),
      };
    });
  const structuredElevatorDetails = [
    ...new Set(structuredElevators.map(({ value }) => value).filter(Boolean)),
  ];
  const elevatorConflict =
    structuredElevators.some(({ conflict }) => conflict) ||
    (building.has_lift === false &&
      (elevatorCount > 0 || elevatorType || structuredElevatorDetails.length > 0)) ||
    (elevatorCount === 0 && (elevatorType || structuredElevatorDetails.length > 0)) ||
    (building.has_lift === true && elevatorCount === 0);
  const elevatorDetails = elevatorConflict
    ? null
    : structuredElevatorDetails.length > 0
      ? structuredElevatorDetails.join('; ')
      : [
          elevatorCount > 0 ? String(elevatorCount) : null,
          elevatorType,
        ]
          .filter(Boolean)
          .join(' · ');
  const hasConfirmedNoElevators =
    !elevatorConflict &&
    (building.has_lift === false || (elevatorCount === 0 && building.has_lift !== true));
  const facts = [
    year ? { label: t.common.year, value: String(year) } : null,
    floors ? { label: t.common.floors, value: String(floors) } : null,
    ceilings
      ? { label: cardCopy.ceilingHeight, value: `${ceilings} ${cardCopy.meters}` }
      : null,
    explicitConstruction
      ? { label: cardCopy.floorConstruction, value: explicitConstruction }
      : null,
    hasConfirmedNoElevators
      ? { label: cardCopy.noElevators, value: null }
      : elevatorDetails
        ? { label: cardCopy.elevators, value: elevatorDetails }
        : null,
  ].filter(Boolean);
  const detailsPath = `/house/${building.id}`;

  return (
    <article
      className={cn(
        'group flex h-full w-full flex-col overflow-hidden border border-white/10 bg-[#263033]',
        variant === 'popup' && 'max-h-[70vh] w-[300px] overflow-y-auto'
      )}
    >
      <div
        className={cn(
          'relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#30383b]',
          variant === 'popup' && 'aspect-[16/9]'
        )}
      >
        <HousePhoto building={building} src={photo} />
        {metro ? (
          <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] break-words bg-[#1a2025]/90 px-3 py-1.5 text-[13px] font-medium leading-snug text-white">
            {metro}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="break-words text-[22px] font-semibold leading-snug text-white [overflow-wrap:anywhere]">
          {building.address}
        </h3>
        {facts.length ? (
          <ul className="mt-4 space-y-2">
            {facts.map(({ label, value }) => (
              <li
                key={label}
                className={cn(
                  'text-[13px] leading-relaxed',
                  value
                    ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-3'
                    : 'font-medium text-white'
                )}
              >
                <span className={value ? 'text-[#b0b8bc]' : ''}>{label}</span>
                {value ? (
                  <span className="break-words font-medium text-white [overflow-wrap:anywhere]">
                    {value}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        <a
          href={detailsPath}
          onClick={(event) => {
            if (!onNavigate) return;
            event.preventDefault();
            event.stopPropagation();
            onNavigate(detailsPath);
          }}
          className="mt-auto inline-flex min-h-10 w-full items-center justify-center rounded-md bg-primary px-3 text-[14px] font-semibold text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {cardCopy.details}
        </a>
      </div>
    </article>
  );
}
