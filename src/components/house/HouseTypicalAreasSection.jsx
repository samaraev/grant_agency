import { t } from '@/lib/i18n';

export default function HouseTypicalAreasSection({ areas }) {
  if (!areas.length) return null;

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.layoutTitle}</h2>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2">
        {areas.map((note) => (
          <div key={note.id || `${note.layout}-${note.area}`} className="border border-border p-4">
            <dt className="text-base font-semibold text-foreground">{note.layout}</dt>
            <dd className="mt-1 text-base text-foreground">{note.area}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-base leading-relaxed text-foreground">{t.house.typicalAreasNote}</p>
    </section>
  );
}
