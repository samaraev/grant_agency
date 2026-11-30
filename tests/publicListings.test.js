import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublicSaleProperties, isPublicCopyAllowed } from '../src/lib/publicListings.js';

test('public listings include sale properties only', () => {
  const sale = { id: 'sale', deal_type: 'sale' };
  assert.deepEqual(
    getPublicSaleProperties([
      sale,
      { id: 'rent', deal_type: 'rent' },
      { id: 'unknown' },
      null,
    ]),
    [sale]
  );
  assert.deepEqual(getPublicSaleProperties(null), []);
});

test('public descriptions suppress rental references in Russian and English only', () => {
  assert.equal(isPublicCopyAllowed('Квартира сдаётся в аренду.'), false);
  assert.equal(isPublicCopyAllowed('Not available for rental.'), false);
  assert.equal(isPublicCopyAllowed('Current building details are confirmed.'), true);
});
