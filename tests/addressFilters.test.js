import test from 'node:test';
import assert from 'node:assert/strict';
import { getMetroOptions, matchesMetro, matchesPropertyCategory } from '../src/lib/addressFilters.js';

test('metro options only include unique non-empty values present in published buildings', () => {
  assert.deepEqual(
    getMetroOptions([
      { metro: ' Фрунзенская — 8 минут пешком ' },
      { metro: 'Фрунзенская — 8 минут пешком' },
      { metro: '' },
      {},
    ]),
    ['Фрунзенская — 8 минут пешком']
  );
});

test('property categories only match explicit verified types', () => {
  assert.equal(matchesPropertyCategory({ expert_verified: true, property_type: 'apartment' }, 'residential'), true);
  assert.equal(matchesPropertyCategory({ expert_verified: true, property_type: 'office' }, 'commercial'), true);
  assert.equal(matchesPropertyCategory({ expert_verified: false, property_type: 'apartment' }, 'residential'), false);
  assert.equal(matchesPropertyCategory({ expert_verified: true, property_type: 'unknown' }, 'residential'), false);
  assert.equal(matchesPropertyCategory({}, ''), true);
});

test('metro filtering keeps records without metro data until a station is selected', () => {
  assert.equal(matchesMetro({}, ''), true);
  assert.equal(matchesMetro({ metro: 'Фрунзенская — 8 минут пешком' }, 'Фрунзенская — 8 минут пешком'), true);
  assert.equal(matchesMetro({}, 'Фрунзенская — 8 минут пешком'), false);
});
