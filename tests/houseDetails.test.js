import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanHouseText,
  getHouseFacts,
  getLivingFeatures,
  getTypicalAreas,
} from '../src/lib/houseDetails.js';

const labels = {
  year: 'Год постройки',
  floors: 'Этажность',
  entrances: 'Подъезды',
  apartments: 'Квартиры',
  series: 'Серия',
  meters: 'м',
  parking: 'Парковка',
  parkingTypes: { underground: 'подземная' },
  architecture: 'Архитектура',
  wallMaterial: 'Материал стен',
  floorConstruction: 'Тип перекрытий',
  ceilingHeight: 'Высота потолков',
  elevatorCount: 'Лифты',
  noElevators: 'Лифтов нет',
};

test('house facts include confirmed floor construction and elevator details only', () => {
  const { keyFacts, passportFacts } = getHouseFacts({
    year_built: 1912,
    floors: 5,
    ceilings: 3.2,
    floor_construction: 'unknown',
    floor_type: 'reinforced_concrete',
    series_or_type: 'Individual project',
    elevator_count: '',
    elevators: [
      { type: 'passenger', count: 2 },
      { type: 'freight', count: 1 },
    ],
  }, 'ru', labels);

  assert.deepEqual(keyFacts, [
    { label: 'Год постройки', value: '1912' },
    { label: 'Этажность', value: '5' },
    { label: 'Высота потолков', value: '3,2 м' },
    { label: 'Тип перекрытий', value: 'железобетонные' },
    { label: 'Лифты', value: 'пассажирский: 2; грузовой: 1' },
  ]);
  assert.ok(passportFacts.some(({ label, value }) =>
    label === 'Серия' && value === 'Individual project'
  ));
});

test('elevator facts allow a confirmed type without guessing its count', () => {
  const { keyFacts } = getHouseFacts({
    elevators: [{ type: 'combined' }],
    has_lift: true,
  }, 'ru', labels);

  assert.deepEqual(keyFacts, [
    { label: 'Лифты', value: 'совмещённый' },
  ]);
});

test('confirmed no-elevator state is shown and conflicting data is hidden', () => {
  const noElevators = getHouseFacts({ has_lift: false }, 'ru', labels);
  const conflict = getHouseFacts({
    has_lift: false,
    elevator_count: 2,
    elevator_type: 'passenger',
  }, 'ru', labels);

  assert.deepEqual(noElevators.keyFacts, [
    { label: 'Лифты', value: 'Лифтов нет' },
  ]);
  assert.deepEqual(conflict.keyFacts, []);
});

test('unrecognized construction and elevator categories are not guessed', () => {
  const { keyFacts } = getHouseFacts({
    floor_construction: 'reinforced concrete, quality 8/10',
    elevator_type: 'express',
  }, 'ru', labels);

  assert.deepEqual(keyFacts, []);
});

test('empty facts and apartment notes from another building are hidden', () => {
  assert.deepEqual(getHouseFacts({}, 'ru', labels), {
    keyFacts: [],
    passportFacts: [],
  });
  assert.deepEqual(getTypicalAreas([
    { id: 'mine', building_id: 'house-1', layout_type: '2-комнатная', area_range: '50–60 м²' },
    { id: 'other', building_id: 'house-2', layout_type: '3-комнатная', area_range: '70–80 м²' },
  ], 'house-1'), [
    { id: 'mine', layout: '2-комнатная', area: '50–60 м²' },
  ]);
});

test('about text is preserved and living observations omit repeated facts', () => {
  const sourceText = '  Original text from the source post, with its wording.  ';
  assert.equal(cleanHouseText(sourceText), sourceText.trim());

  assert.deepEqual(getLivingFeatures({
    features: ['Quiet courtyard', 'Reinforced concrete floors'],
    parking_type: 'underground',
  }, 'Original text from the source post.', {
    parking: 'Parking',
    parkingTypes: { underground: 'Underground parking' },
  }, [
    { label: 'Floor construction', value: 'reinforced concrete' },
    { label: 'Parking', value: 'Underground parking' },
  ]), ['Quiet courtyard']);
});
