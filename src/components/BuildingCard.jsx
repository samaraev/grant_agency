import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { dealLabel, formatArea, formatPrice } from '@/lib/price';
import { t } from '@/lib/i18n';

export default function BuildingCard({ building, showFlags = false }) {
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
        {building.deal_type !== 'rent' ? (
          <span className="absolute right-0 top-0 border-b border-l border-white/15 bg-[#1a2025]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-white">
            {dealLabel(building)}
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
        {building.deal_type !== 'rent' ? (
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[15px] font-semibold text-[#c9b28c]">{formatPrice(building)}</span>
            {building.area ? (
              <span className="text-[11.5px] uppercase tracking-[0.12em] text-[#778287]">
                {formatArea(building)}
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
        {building.features?.[0] ? (
          <p className="mt-4 line-clamp-2 text-[13px] leading-relaxed text-[#b0b8bc]">
            {building.features[0]}
          </p>
        ) : null}
        <Link
          to={`/house/${building.id}`}
          className="mt-5 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:text-[#c9b28c]"
        >
          {t.common.watchHouse}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}