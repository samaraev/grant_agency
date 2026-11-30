import BuildingsMap from '@/components/BuildingsMap';
import SectionHeading from '@/components/SectionHeading';
import { featuredBuildings } from '@/lib/khamovniki';
import { t } from '@/lib/i18n';

export default function MapSection({ buildings = [] }) {
  const m = t.homepage.map;
  const featured = featuredBuildings(buildings);
  const ordered = [...featured, ...buildings.filter((item) => !item.is_featured)];

  return (
    <section id="map" className="border-y border-white/10 bg-[#1f272b]">
      <div className="mx-auto max-w-[1240px] px-5 py-16 lg:px-8 lg:py-20">
        <SectionHeading marker={m.marker} title={m.title} subtitle={m.subtitle} />
        <div className="mt-10">
          <BuildingsMap buildings={ordered} compactPopups />
        </div>
      </div>
    </section>
  );
}