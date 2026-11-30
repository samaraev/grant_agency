import { Link } from 'react-router-dom';
import { ArrowRight, Check, GitCompareArrows } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { t } from '@/lib/i18n';
import { getPublicSaleProperties, isPublicCopyAllowed } from '@/lib/publicListings';
import { cn } from '@/lib/utils';

export default function BuildingCard({
  building,
  showFlags = false,
  compared = false,
  canCompare = true,
  onCompare,
}) {
  const properties = getPublicSaleProperties(building.properties);
  const feature = building.features?.find(isPublicCopyAllowed);
  const verifiedType = building.expert_verified === true
    ? t.propertyTypes[building.property_type]
    : '';
  return (
    <article className="group flex flex-col border border-white/10 bg-[#263033] transition-colors hover:border-[#c8102e]/60">
      <Link to={`/house/${building.id}`} className="relative block overflow-hidden">
        <div className="aspect-[4/3] w-full overflow-hidden bg-[#1f272b]">
          {building.photos?.[0] ? (
            <Image
              src={building.photos[0]}
              alt={`${t.common.photoAlt} ${building.address}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          ) : null}
        </div>
        {building.district ? (
          <span className="absolute left-0 top-0 bg-[#1a2025]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#c9b28c]">
            {building.district}
          </span>
        ) : null}
        {properties.length ? (
          <span className="absolute right-0 top-0 border-b border-l border-white/15 bg-[#1a2025]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-white">
            {properties.length} {t.search.propertyCount}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[19px] font-bold leading-snug text-white">
          <Link to={`/house/${building.id}`}>{building.address}</Link>
        </h3>
        {showFlags && (building.is_priority || building.expert_verified) ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {building.is_priority ? (
              <span className="bg-[#c9b28c] px-2 py-1 text-[9.5px] uppercase tracking-[0.16em] text-[#1a2025]">
                {t.house.priorityBadge}
              </span>
            ) : null}
            {building.expert_verified ? (
              <span className="border border-white/15 px-2 py-1 text-[9.5px] uppercase tracking-[0.16em] text-[#b0b8bc]">
                {t.house.verifiedBadge}
              </span>
            ) : null}
          </div>
        ) : null}
        {verifiedType || building.series_or_type ? (
          <p className="mt-2 text-[12px] uppercase tracking-[0.14em] text-[#778287]">
            {verifiedType}
            {verifiedType && building.series_or_type ? ' · ' : ''}
            {building.series_or_type || ''}
          </p>
        ) : null}
        <p className="mt-2 text-[12px] text-[#8f9a9f]">
          {properties.length
            ? `${t.search.availableProperties}: ${properties.length}`
            : t.house.noProperties}
        </p>
        {feature ? (
          <p className="mt-4 line-clamp-2 text-[13px] leading-relaxed text-[#b0b8bc]">
            {feature}
          </p>
        ) : null}
        <Link
          to={`/house/${building.id}`}
          className="mt-5 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:text-[#c9b28c]"
        >
          {t.common.watchHouse}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        {onCompare ? (
          <button
            type="button"
            onClick={() => onCompare(building)}
            disabled={!compared && !canCompare}
            aria-pressed={compared}
            className={cn(
              'mt-3 flex min-h-[36px] items-center gap-1.5 border border-white/15 px-3 text-[11px] text-white transition-colors hover:border-[#c9b28c] disabled:cursor-not-allowed disabled:opacity-40',
              compared && 'border-[#c9b28c] text-[#c9b28c]'
            )}
          >
            {compared ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />}
            {compared ? t.common.remove : t.common.compare}
          </button>
        ) : null}
      </div>
    </article>
  );
}