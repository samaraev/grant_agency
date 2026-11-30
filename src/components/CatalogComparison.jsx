import { X } from 'lucide-react';
import { formatArea, formatPrice, propertyTypeLabel } from '@/lib/price';
import { t } from '@/lib/i18n';

function display(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : t.search.unknown;
  if (value === true) return t.common.yes;
  if (value === false) return t.common.no;
  return value === undefined || value === null || value === '' ? t.search.unknown : value;
}

export default function CatalogComparison({ items, mode, onRemove }) {
  if (!items.length) return null;

  const rows =
    mode === 'properties'
      ? [
          [t.search.building, (item) => item.building?.address],
          [t.common.type, (item) => propertyTypeLabel(item)],
          [t.common.deal, (item) => t.deals[item.deal_type] || t.search.unknown],
          [t.search.availability, (item) => t.search[item.availability] || t.search.unknown],
          [t.search.rooms, (item) => item.rooms],
          [t.common.price, (item) => formatPrice(item)],
          [t.common.area, (item) => (item.area ? formatArea(item) : null)],
          [t.search.floor, (item) => item.floor],
          [t.search.verified, (item) => (item.expert_verified ? t.common.yes : t.search.notVerified)],
          [t.common.features, (item) => item.features],
        ]
      : [
          [t.common.address, (item) => item.address],
          [t.search.buildingYear, (item) => item.year_built],
          [t.common.series, (item) => item.series_or_type],
          [t.search.architecturalStyle, (item) => item.architectural_style],
          [t.common.floors, (item) => item.floors],
          [t.common.entrances, (item) => item.entrances],
          [t.search.lift, (item) => (item.has_lift === undefined ? null : item.has_lift)],
          [t.search.parking, (item) => t.search.parkingTypes[item.parking_type] || null],
          [t.search.amenities, (item) => item.amenities],
          [t.search.verified, (item) => (item.expert_verified ? t.common.yes : t.search.notVerified)],
        ];

  return (
    <section className="mt-10 border border-white/10 bg-[#1f272b] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow">{t.search.compareTitle}</div>
          <h2 className="mt-2 text-[20px] font-bold text-white">{t.search.compareTitle}</h2>
        </div>
        <p className="text-[12px] text-[#8f9a9f]">{t.search.compareLimit}</p>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
          <thead>
            <tr>
              <th className="w-[150px] border-b border-white/10 py-3 pr-4 text-[#778287]"></th>
              {items.map((item) => (
                <th key={item.id} className="border-b border-white/10 px-3 py-3 text-white">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold">
                      {mode === 'properties' ? item.building?.address : item.address}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`${t.common.remove}: ${mode === 'properties' ? item.building?.address : item.address}`}
                      className="text-[#8f9a9f] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, getValue]) => (
              <tr key={label} className="border-b border-white/8">
                <th className="py-3 pr-4 font-medium text-[#8f9a9f]">{label}</th>
                {items.map((item) => (
                  <td key={item.id} className="px-3 py-3 text-[#d7dcde]">
                    {display(getValue(item))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
