import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeBuildingAddress,
  publicPropertyQuery,
  projectBuilding,
  projectProperty,
} from '../base44/shared/publicCatalog.js';
import { prepareBuildingWriteArgs } from '../base44/shared/buildingWrites.js';

test('public building projection excludes internal verification sources and legacy listing fields', () => {
  const result = projectBuilding({
    id: 'building-1',
    address: 'ул. Пречистенка, 17',
    year_built: 1910,
    source_url: 'private-source',
    verified_by: 'staff@example.com',
    deal_type: 'sale',
    price: 100,
    owner_phone: '+79990000000',
  });

  assert.deepEqual(result, {
    id: 'building-1',
    address: 'ул. Пречистенка, 17',
    year_built: 1910,
  });
});

test('public property projection includes only published-catalog fields', () => {
  const result = projectProperty({
    id: 'property-1',
    building_id: 'building-1',
    availability: 'available',
    price: 100,
    publication_authorized: true,
    owner_name: 'Confidential',
    internal_notes: 'Confidential',
  });

  assert.deepEqual(result, {
    id: 'property-1',
    building_id: 'building-1',
    availability: 'available',
    price: 100,
  });
});

test('public property queries require owner publication consent and default to available records', () => {
  assert.deepEqual(publicPropertyQuery(), {
    is_published: true,
    publication_authorized: true,
    availability: 'available',
  });
  assert.deepEqual(publicPropertyQuery({ availability: 'reserved', buildingId: 'building-1' }), {
    is_published: true,
    publication_authorized: true,
    availability: 'reserved',
    building_id: 'building-1',
  });
  assert.deepEqual(publicPropertyQuery({ priceMin: 100, priceMax: 200, areaMin: 40 }), {
    is_published: true,
    publication_authorized: true,
    availability: 'available',
    price: { $gte: 100, $lte: 200 },
    area: { $gte: 40 },
  });
});

test('building address normalization is case and punctuation insensitive', () => {
  assert.equal(
    normalizeBuildingAddress('УЛ. Пречистенка, 17'),
    normalizeBuildingAddress('ул Пречистенка 17')
  );
  assert.equal(normalizeBuildingAddress('Ёлочная улица, 4'), 'елочная улица 4');
});

test('building create and bulk write methods preserve the Base44 argument shape', () => {
  const building = { address: 'ул. Остоженка, 10' };
  const created = prepareBuildingWriteArgs('create', [building]);
  assert.deepEqual(created.args, [{ ...building, address_key: 'ул остоженка 10' }]);

  const bulk = prepareBuildingWriteArgs('bulkCreate', [[building]]);
  assert.deepEqual(bulk.args, [[{ ...building, address_key: 'ул остоженка 10' }]]);
});

test('building writes reject normalized duplicates and allow address-preserving partial updates', () => {
  const duplicate = prepareBuildingWriteArgs(
    'create',
    [{ address: 'УЛ Остоженка 10' }],
    [{ id: 'existing', address: 'ул. Остоженка, 10' }]
  );
  assert.equal(duplicate.error, 'duplicate_address');

  const update = prepareBuildingWriteArgs(
    'update',
    ['existing', { description: 'Updated facts' }],
    [{ id: 'existing', address: 'ул. Остоженка, 10' }]
  );
  assert.deepEqual(update.args, ['existing', {
    description: 'Updated facts',
    address_key: 'ул остоженка 10',
  }]);
});
