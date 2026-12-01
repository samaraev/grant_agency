import { t } from '@/lib/i18n';

export default function HouseFeaturesSection({ features }) {
  if (!features.length) return null;

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.featuresTitle}</h2>
      <ul className="mt-5 divide-y divide-border border-y border-border">
        {features.map((feature) => (
          <li key={feature} className="py-4 text-lg leading-relaxed text-foreground">
            {feature}
          </li>
        ))}
      </ul>
    </section>
  );
}
