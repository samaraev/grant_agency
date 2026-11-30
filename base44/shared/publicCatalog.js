export const PUBLIC_BUILDING_FIELDS = [
  'id',
  'address',
  'city',
  'district',
  'street',
  'house_number',
  'property_type',
  'year_built',
  'series_or_type',
  'architectural_style',
  'amenities',
  'parking_type',
  'floors',
  'entrances',
  'apartments_count',
  'ceilings',
  'has_lift',
  'wall_material',
  'floor_construction',
  'floor_type',
  'slab_type',
  'elevator_count',
  'elevator_type',
  'elevators',
  'metro',
  'description',
  'features',
  'photos',
  'videos',
  'history',
  'floor_plan_photos',
  'latitude',
  'longitude',
  'is_published',
  'is_priority',
  'expert_verified',
  'is_featured',
  'featured_order',
  'neighborhood_group',
  'verified_at',
  'updated_at',
];

export const PUBLIC_PROPERTY_FIELDS = [
  'id',
  'building_id',
  'property_type',
  'deal_type',
  'rooms',
  'price',
  'area',
  'floor',
  'availability',
  'description',
  'features',
  'photos',
  'expert_verified',
  'verified_at',
  'is_published',
  'updated_at',
];

export const PUBLIC_APARTMENT_NOTE_FIELDS = [
  'id',
  'building_id',
  'layout_type',
  'area_range',
];

export function projectFields(record, fields) {
  if (!record || typeof record !== 'object') return null;
  return Object.fromEntries(
    fields.filter((field) => record[field] !== undefined).map((field) => [field, record[field]])
  );
}

export function projectBuilding(record) {
  return projectFields(record, PUBLIC_BUILDING_FIELDS);
}

export function projectProperty(record) {
  return projectFields(record, PUBLIC_PROPERTY_FIELDS);
}

export function projectApartmentNote(record) {
  return projectFields(record, PUBLIC_APARTMENT_NOTE_FIELDS);
}

export function publicPropertyQuery(filters = {}) {
  const query = {
    is_published: true,
    publication_authorized: true,
    availability: filters.availability || 'available',
  };
  if (filters.propertyType) query.property_type = filters.propertyType;
  if (filters.dealType) query.deal_type = filters.dealType;
  if (filters.buildingId) query.building_id = filters.buildingId;
  if (filters.rooms !== undefined) query.rooms = filters.rooms;

  for (const [field, minimum, maximum] of [
    ['price', filters.priceMin, filters.priceMax],
    ['area', filters.areaMin, filters.areaMax],
    ['floor', filters.floorMin, filters.floorMax],
  ]) {
    const range = {};
    if (minimum !== undefined) range.$gte = minimum;
    if (maximum !== undefined) range.$lte = maximum;
    if (Object.keys(range).length) query[field] = range;
  }
  return query;
}

export function normalizeBuildingAddress(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.,;:№#]/g, ' ')
    .replace(/[—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
