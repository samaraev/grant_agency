import { Link } from 'react-router-dom';
import { ArrowRight, Check, GitCompareArrows } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { dealLabel, formatArea, formatPrice, propertyTypeLabel } from '@/lib/price';
import { isPublicCopyAllowed } from '@/lib/publicListings';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function PropertyCard({ property, compared, canCompare, onCompare }) {
  const building = property.building || {};
  const photo = property.photos?.[0] || building.photos?.[0];
  const description = isPublicCopyAllowed(property.description) ? property.description : '';

  return (
    <article className="group flex flex-col border border-white/10 bg-[#263033] transition-colors hover:border-[#c8102e]/60">
      <Link
        to={`/house/${building.id}#property-${property.id}`}
        className="relative block overflow-hidden"
      >
        <div className="aspect-[4/3] w-full overflow-hidden bg-[#1f272b]">
          {photo ? (
            <Image
              src={photo}
              alt={`${t.common.photoAlt} ${building.address}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
          ) : null}
        </div>
        <span className="absolute right-0 top-0 border-b border-l border-white/15 bg-[#1a2025]/85 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-white">
          {dealLabel(property)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[19px] font-bold leading-snug text-white">
          <Link to={`/house/${building.id}#property-${property.id}`}>{building.address}</Link>
        </h3>
        <p className="mt-1 text-[12px] uppercase tracking-[0.14em] text-[#778287]">
          {propertyTypeLabel(property)}
          {property.rooms !== undefined && property.rooms !== null ? ` · ${property.rooms} ${t.search.rooms.toLowerCase()}` : ''}
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[15px] font-semibold text-[#c9b28c]">{formatPrice(property)}</span>
          {property.area ? (
            <span className="text-[11.5px] uppercase tracking-[0.12em] text-[#778287]">
              {formatArea(property)}
            </span>
          ) : null}
          {property.floor !== undefined && property.floor !== null ? (
            <span className="text-[11.5px] uppercase tracking-[0.12em] text-[#778287]">
              {property.floor} {t.common.floorShort}
            </span>
          ) : null}
        </div>
        {description ? (
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#b0b8bc]">
            {description}
          </p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <span
            className={cn(
              'text-[10px] uppercase tracking-[0.14em]',
              property.expert_verified ? 'text-[#c9b28c]' : 'text-[#778287]'
            )}
          >
            {property.expert_verified ? t.search.verified : t.search.notVerified}
          </span>
          <button
            type="button"
            onClick={() => onCompare(property)}
            disabled={!compared && !canCompare}
            aria-pressed={compared}
            className="flex min-h-[36px] items-center gap-1.5 border border-white/15 px-3 text-[11px] text-white transition-colors hover:border-[#c9b28c] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {compared ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />}
            {compared ? t.common.remove : t.common.compare}
          </button>
          <Link
            to={`/house/${building.id}#property-${property.id}`}
            className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#c9b28c] transition-colors hover:text-white"
          >
            {t.common.watchHouse}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
