const PROPERTY_CATEGORIES = {
  residential: new Set(['residential', 'apartment', 'penthouse', 'dacha', 'estate']),
  commercial: new Set(['office', 'corporate_housing']),
};

export function getMetroOptions(buildings) {
  return [
    ...new Set(
      buildings
        .map((building) => (typeof building.metro === 'string' ? building.metro.trim() : ''))
        .filter(Boolean)
    ),
  ].sort();
}

export function matchesMetro(building, metro) {
  return !metro || (typeof building.metro === 'string' && building.metro.trim() === metro);
}

export function matchesPropertyCategory(building, category) {
  if (!category) return true;
  const propertyTypes = PROPERTY_CATEGORIES[category];
  return Boolean(
    propertyTypes &&
      building.expert_verified === true &&
      propertyTypes.has(building.property_type)
  );
}
