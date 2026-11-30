const RENTAL_REFERENCE =
  /\b(?:rent(?:al|als|ed|ing|s)?|lease(?:d|s|ing)?|tenant(?:s|cy|cies)?|landlord(?:s)?|letting(?:s)?|to\s+let|let(?:ting)?\s+out|sublet(?:ting)?)\b|аренд[а-яё]*|сда(?:ть|ться|вать|ю|шь|[её]т(?:ся)?|[её]м|ют(?:ся)?|л(?:а|и)?|м)(?![а-яё])|на[её]м[а-яё]*/iu;

export function isPublicCopyAllowed(value) {
  return typeof value === 'string' && !RENTAL_REFERENCE.test(value);
}

export function getPublicSaleProperties(properties) {
  if (!Array.isArray(properties)) return [];
  return properties.filter((property) => property?.deal_type === 'sale');
}
