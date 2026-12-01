import { isPublicCopyAllowed } from './publicListings.js';

const PLACEHOLDER_TEXT =
  /^(?:[-—–]|n\/a|unknown|not available|no data|нет данных|не указано|неизвестно|не подтверждено|нет информации)$/iu;

const ELEVATOR_TYPES = {
  passenger: { ru: 'пассажирский', en: 'passenger' },
  passenger_lift: { ru: 'пассажирский', en: 'passenger' },
  passenger_elevator: { ru: 'пассажирский', en: 'passenger' },
  пассажирский: { ru: 'пассажирский', en: 'passenger' },
  пассажирский_лифт: { ru: 'пассажирский', en: 'passenger' },
  freight: { ru: 'грузовой', en: 'freight' },
  freight_lift: { ru: 'грузовой', en: 'freight' },
  freight_elevator: { ru: 'грузовой', en: 'freight' },
  грузовой: { ru: 'грузовой', en: 'freight' },
  грузовой_лифт: { ru: 'грузовой', en: 'freight' },
  combined: { ru: 'совмещённый', en: 'combined' },
  combined_lift: { ru: 'совмещённый', en: 'combined' },
  совмещённый: { ru: 'совмещённый', en: 'combined' },
  совмещенный: { ru: 'совмещённый', en: 'combined' },
};

const FLOOR_CONSTRUCTION_TYPES = {
  reinforced_concrete: { ru: 'железобетонные', en: 'reinforced concrete' },
  rc: { ru: 'железобетонные', en: 'reinforced concrete' },
  'reinforced concrete': { ru: 'железобетонные', en: 'reinforced concrete' },
  'ж/б': { ru: 'железобетонные', en: 'reinforced concrete' },
  железобетонные: { ru: 'железобетонные', en: 'reinforced concrete' },
  деревянные: { ru: 'деревянные', en: 'wooden' },
  wooden: { ru: 'деревянные', en: 'wooden' },
  wood: { ru: 'деревянные', en: 'wooden' },
  mixed: { ru: 'смешанные', en: 'mixed' },
  смешанные: { ru: 'смешанные', en: 'mixed' },
  other: { ru: 'другие', en: 'other' },
  другое: { ru: 'другие', en: 'other' },
  другие: { ru: 'другие', en: 'other' },
};

export function cleanHouseText(value) {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  return text && !PLACEHOLDER_TEXT.test(text) ? text : '';
}

function publicText(value) {
  const text = cleanHouseText(value);
  return text && isPublicCopyAllowed(text) ? text : '';
}

function positiveNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function nonNegativeNumber(value) {
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function formatNumber(value, lang) {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(value);
}

function formatFloorConstruction(value, lang) {
  const text = cleanHouseText(value);
  const key = text.toLowerCase().replace(/[\s-]+/g, '_');
  return FLOOR_CONSTRUCTION_TYPES[key]?.[lang] || '';
}

function formatElevatorType(value, lang) {
  const text = cleanHouseText(value);
  const key = text.toLowerCase().replace(/[\s-]+/g, '_');
  return ELEVATOR_TYPES[key]?.[lang] || '';
}

function getElevatorValue(building, lang, labels) {
  const topCount = nonNegativeNumber(building.elevator_count);
  const topType = formatElevatorType(building.elevator_type, lang);
  const source = Array.isArray(building.elevators)
    ? building.elevators.filter((item) => item && typeof item === 'object')
    : [];
  const structured = source.map((elevator) => ({
    count: nonNegativeNumber(elevator.count ?? elevator.elevator_count),
    type: formatElevatorType(elevator.type ?? elevator.elevator_type, lang),
  }));
  const useStructured = structured.some(({ count, type }) => count !== null || type);
  const entries = useStructured ? structured : [{ count: topCount, type: topType }];
  const details = entries
    .map(({ count, type }) => {
      if (count > 0 && type) return `${type}: ${formatNumber(count, lang)}`;
      if (type) return type;
      if (count > 0) return formatNumber(count, lang);
      return '';
    })
    .filter(Boolean);
  const hasConfirmedNoElevators =
    building.has_lift === false ||
    topCount === 0 ||
    (useStructured && structured.every(({ count, type }) => count === 0 && !type));
  const hasContradictoryData =
    entries.some(({ count, type }) => count === 0 && Boolean(type)) ||
    (hasConfirmedNoElevators && (details.length > 0 || building.has_lift === true)) ||
    (useStructured && structured.every(({ count, type }) => count === 0 && !type) && topCount > 0) ||
    (useStructured && topCount === 0 && details.length > 0) ||
    (building.has_lift === false && topCount > 0);

  if (hasContradictoryData) return '';
  if (hasConfirmedNoElevators) return labels.noElevators;
  return [...new Set(details)].join('; ');
}

export function getHouseFacts(building, lang, labels) {
  const year = positiveNumber(building.year_built);
  const floors = positiveNumber(building.floors);
  const ceilings = positiveNumber(building.ceilings);
  const floorConstruction = formatFloorConstruction(
    [building.floor_construction, building.floor_type, building.slab_type]
      .map(cleanHouseText)
      .find(Boolean),
    lang
  );
  const elevatorValue = getElevatorValue(building, lang, labels);
  const fact = (label, value) => (value ? { label, value } : null);

  const fields = {
    year: fact(labels.year, year ? String(year) : ''),
    floors: fact(labels.floors, floors ? formatNumber(floors, lang) : ''),
    series: fact(labels.series, cleanHouseText(building.series_or_type)),
    wallMaterial: fact(labels.wallMaterial, cleanHouseText(building.wall_material)),
    entrances: fact(
      labels.entrances,
      positiveNumber(building.entrances)
        ? formatNumber(positiveNumber(building.entrances), lang)
        : ''
    ),
    apartments: fact(
      labels.apartments,
      positiveNumber(building.apartments_count)
        ? formatNumber(positiveNumber(building.apartments_count), lang)
        : ''
    ),
    ceilingHeight: fact(
      labels.ceilingHeight,
      ceilings ? `${formatNumber(ceilings, lang)} ${labels.meters}` : ''
    ),
    floorConstruction: fact(labels.floorConstruction, floorConstruction),
    elevators: fact(labels.elevatorCount, elevatorValue),
    architecture: fact(labels.architecture, cleanHouseText(building.architectural_style)),
    parking: fact(
      labels.parking,
      building.parking_type && building.parking_type !== 'unknown'
        ? labels.parkingTypes[building.parking_type] || ''
        : ''
    ),
  };

  const keyFacts = [
    fields.year,
    fields.floors,
    fields.ceilingHeight,
    fields.floorConstruction,
    fields.elevators,
  ].filter(Boolean);
  const passportFacts = [
    fields.year,
    fields.floors,
    fields.series,
    fields.wallMaterial,
    fields.entrances,
    fields.apartments,
    fields.ceilingHeight,
    fields.floorConstruction,
    fields.elevators,
    fields.architecture,
    fields.parking,
  ].filter(Boolean);

  return { keyFacts, passportFacts };
}

export function getTypicalAreas(apartmentNotes, buildingId) {
  if (!Array.isArray(apartmentNotes)) return [];
  return apartmentNotes
    .filter((note) => note?.building_id === buildingId)
    .map((note) => ({
      id: note.id,
      layout: publicText(note.layout_type),
      area: publicText(note.area_range),
    }))
    .filter((note) => note.layout && note.area)
    .sort((a, b) => a.layout.localeCompare(b.layout, undefined, { numeric: true }));
}

export function getLivingFeatures(building, description, labels, passportFacts = []) {
  const descriptionText = description.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const normalize = (value) => value.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
  const parkingType = cleanHouseText(building.parking_type);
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
    const normalized = normalize(feature);
    if (seen.has(normalized) || normalized === descriptionText) return false;
    if (normalized.length >= 12 && descriptionText.includes(normalized)) return false;
    const repeatsFact = passportFacts.some(({ label, value }) => {
      const normalizedValue = normalize(value);
      return normalized === normalize(`${label}: ${value}`) ||
        (normalizedValue.length >= 6 && normalized.includes(normalizedValue));
    });
    if (repeatsFact) return false;
    seen.add(normalized);
    return true;
  });
}

export function uniqueStrings(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(cleanHouseText).filter(Boolean))];
}
