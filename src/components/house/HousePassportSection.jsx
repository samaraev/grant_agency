import { t } from '@/lib/i18n';

export default function HousePassportSection({ facts }) {
  if (!facts.length) return null;

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.characteristics}</h2>
      <dl className="mt-5 grid gap-x-10 sm:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex items-baseline justify-between gap-5 border-b border-border py-4">
            <dt className="text-base text-foreground">{label}</dt>
            <dd className="text-right text-base font-medium text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
