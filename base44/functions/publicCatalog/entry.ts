import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  projectBuilding,
  projectApartmentNote,
  projectProperty,
  publicPropertyQuery,
} from '../../shared/publicCatalog.js';

const PROPERTY_TYPES = new Set([
  'residential',
  'apartment',
  'penthouse',
  'office',
  'corporate_housing',
  'dacha',
  'estate',
]);
const DEAL_TYPES = new Set(['sale', 'rent']);
const AVAILABILITY = new Set(['available', 'reserved']);
const PARKING_TYPES = new Set([
  'unknown',
  'none',
  'street',
  'surface',
  'underground',
  'multi_level',
  'garage',
]);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readFilters(value) {
  if (value === undefined) return {};
  if (!isRecord(value)) return null;

  const filters = {};
  const stringKeys = [
    'query',
    'district',
    'street',
    'neighborhoodGroup',
    'buildingId',
  ];
  for (const key of stringKeys) {
    if (value[key] !== undefined) {
      if (typeof value[key] !== 'string' || value[key].length > 160) return null;
      filters[key] = value[key].trim();
    }
  }
  if (value.propertyType !== undefined) {
    if (!PROPERTY_TYPES.has(value.propertyType)) return null;
    filters.propertyType = value.propertyType;
  }
  if (value.dealType !== undefined) {
    if (!DEAL_TYPES.has(value.dealType)) return null;
    filters.dealType = value.dealType;
  }
  if (value.availability !== undefined) {
    if (!AVAILABILITY.has(value.availability)) return null;
    filters.availability = value.availability;
  }
  if (value.parkingType !== undefined) {
    if (!PARKING_TYPES.has(value.parkingType)) return null;
    filters.parkingType = value.parkingType;
  }
  if (value.rooms !== undefined) {
    const rooms = Number(value.rooms);
    if (!Number.isFinite(rooms) || rooms < 0 || rooms > 20) return null;
    filters.rooms = rooms;
  }
  for (const key of [
    'priceMin',
    'priceMax',
    'areaMin',
    'areaMax',
    'floorMin',
    'floorMax',
    'yearMin',
    'yearMax',
  ]) {
    if (value[key] !== undefined && value[key] !== '') {
      const number = Number(value[key]);
      if (!Number.isFinite(number) || number < 0) return null;
      filters[key] = number;
    }
  }
  for (const [minimum, maximum] of [
    ['priceMin', 'priceMax'],
    ['areaMin', 'areaMax'],
    ['floorMin', 'floorMax'],
    ['yearMin', 'yearMax'],
  ]) {
    if (filters[minimum] !== undefined && filters[maximum] !== undefined &&
      filters[minimum] > filters[maximum]) return null;
  }
  if (value.hasLift !== undefined) {
    if (typeof value.hasLift !== 'boolean') return null;
    filters.hasLift = value.hasLift;
  }
  if (value.expertVerified !== undefined) {
    if (typeof value.expertVerified !== 'boolean') return null;
    filters.expertVerified = value.expertVerified;
  }
  return filters;
}

function buildingMatches(building, filters) {
  if (filters.district && building.district !== filters.district) return false;
  if (filters.street && building.street !== filters.street) return false;
  if (filters.neighborhoodGroup && building.neighborhood_group !== filters.neighborhoodGroup) {
    return false;
  }
  if (filters.parkingType && building.parking_type !== filters.parkingType) return false;
  if (filters.hasLift !== undefined && building.has_lift !== filters.hasLift) return false;
  if (filters.expertVerified !== undefined && building.expert_verified !== filters.expertVerified) {
    return false;
  }
  if (
    ((filters.yearMin !== undefined || filters.yearMax !== undefined) &&
      !Number.isFinite(Number(building.year_built))) ||
    (filters.yearMin !== undefined && Number(building.year_built) < filters.yearMin) ||
    (filters.yearMax !== undefined && Number(building.year_built) > filters.yearMax)
  ) {
    return false;
  }
  if (filters.query) {
    const query = filters.query.toLocaleLowerCase();
    const haystack = [
      building.address,
      building.street,
      building.district,
      building.city,
      building.architectural_style,
      ...(building.amenities || []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLocaleLowerCase();
    if (!haystack.includes(query)) return false;
  }
  return true;
}

function propertyMatches(property, building, filters) {
  if (!filters.query) return true;
  const query = filters.query.toLocaleLowerCase();
  const haystack = [
    property.description,
    ...(property.features || []),
    building.address,
    building.street,
    building.district,
    building.city,
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();
  return haystack.includes(query);
}

function readLimit(value, fallback, maximum) {
  const limit = Number(value);
  if (!Number.isInteger(limit)) return fallback;
  return Math.max(1, Math.min(maximum, limit));
}

function items(page) {
  return Array.isArray(page?.items) ? page.items : [];
}

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body;
  try {
    const raw = await req.text();
    if (raw.length > 20_000) {
      return Response.json({ error: 'Request too large' }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (!isRecord(body)) return Response.json({ error: 'Invalid request' }, { status: 400 });

  const filters = readFilters(body.filters);
  if (!filters) return Response.json({ error: 'Invalid filters' }, { status: 400 });

  try {
    const base44 = createClientFromRequest(req);
    if (body.action === 'buildings') {
      const page = await base44.asServiceRole.entities.Building.filter(
        { is_published: true },
        { sort: 'address', limit: readLimit(body.limit, 200, 500) }
      );
      const buildings = items(page).filter((building) => buildingMatches(building, filters));
      const propertyPage = await base44.asServiceRole.entities.Property.filter(
        publicPropertyQuery(),
        { sort: '-updated_at', limit: 1000 }
      );
      const propertiesByBuilding = new Map();
      const buildingIds = new Set(buildings.map((building) => building.id));
      for (const property of items(propertyPage)) {
        if (!buildingIds.has(property.building_id)) continue;
        const group = propertiesByBuilding.get(property.building_id) || [];
        group.push(projectProperty(property));
        propertiesByBuilding.set(property.building_id, group);
      }
      return Response.json(
        {
          items: buildings.map((building) => ({
            ...projectBuilding(building),
            properties: propertiesByBuilding.get(building.id) || [],
          })),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (body.action === 'properties') {
      const [propertyPage, buildingPage] = await Promise.all([
        base44.asServiceRole.entities.Property.filter(
          publicPropertyQuery(filters),
          { sort: '-updated_at', limit: readLimit(body.limit, 200, 1000) }
        ),
        base44.asServiceRole.entities.Building.filter(
          { is_published: true },
          { sort: 'address', limit: 1000 }
        ),
      ]);
      const buildings = new Map(
        items(buildingPage)
          .filter((building) => buildingMatches(building, { ...filters, query: '' }))
          .map((building) => [building.id, building])
      );
      const results = items(propertyPage)
        .filter((property) => {
          const building = buildings.get(property.building_id);
          return building && propertyMatches(property, building, filters);
        })
        .map((property) => ({
          ...projectProperty(property),
          building: projectBuilding(buildings.get(property.building_id)),
        }));
      return Response.json(
        { items: results },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (body.action === 'building') {
      if (typeof body.id !== 'string' || body.id.length > 160) {
        return Response.json({ error: 'Invalid building id' }, { status: 400 });
      }
      const building = await base44.asServiceRole.entities.Building.get(body.id);
      if (!building || building.is_published === false) {
        return Response.json({ error: 'Not found' }, { status: 404 });
      }
      const apartmentNotePage = await base44.asServiceRole.entities.ApartmentNote.filter(
        { building_id: body.id },
        { sort: 'created_date', limit: 100 }
      );
      return Response.json(
        {
          building: projectBuilding(building),
          apartmentNotes: items(apartmentNotePage).map(projectApartmentNote),
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return Response.json({ error: 'Invalid action' }, { status: 400 });
  } catch {
    console.error('publicCatalog request failed');
    return Response.json({ error: 'Catalog unavailable' }, { status: 500 });
  }
}
