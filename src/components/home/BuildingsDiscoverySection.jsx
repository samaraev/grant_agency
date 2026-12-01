import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import SectionHeading from '@/components/SectionHeading';
import ShortHouseCard from '@/components/ShortHouseCard';
import { featuredBuildings } from '@/lib/khamovniki';
import { t } from '@/lib/i18n';

export default function BuildingsDiscoverySection({ buildings = [] }) {
  const d = t.homepage.discovery;
  const featured = featuredBuildings(buildings).slice(0, 4);
  const navigate = useNavigate();

  return (
    <section id="homepage-buildings" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-16 lg:px-8 lg:py-20">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeading marker={d.marker} title={d.title} subtitle={d.subtitle} />
        <div className="flex shrink-0">
          <Link
            to="/search"
            className="flex min-h-[40px] items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            {d.directory}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {!featured.length ? (
        <div className="mt-10 border border-white/10 bg-[#1f272b] p-6">
          <p className="max-w-2xl text-[13.5px] leading-relaxed text-[#b0b8bc]">{d.empty}</p>
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {featured.map((building) => (
              <ShortHouseCard
                key={building.id}
                building={building}
                onNavigate={navigate}
                showExtendedDetails
              />
            ))}
          </div>

          <p className="mt-6 max-w-3xl text-[12px] leading-relaxed text-[#778287]">{d.note}</p>
        </>
      )}
    </section>
  );
}