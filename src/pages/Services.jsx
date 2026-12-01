import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { useLead } from '@/components/LeadProvider';
import { applySeo } from '@/lib/seo';
import { track } from '@/lib/track';
import { t } from '@/lib/i18n';
import { useLang } from '@/components/LanguageProvider';

function ServiceCard({ service, onCta, primary }) {
  return (
    <article
      className={`flex h-full flex-col justify-between gap-6 border p-6 sm:p-8 ${
        primary ? 'border-[#c8102e]/50 bg-[#263033] lg:p-10' : 'border-white/10 bg-[#1f272b]'
      }`}
    >
      <div>
        <h3 className={`${primary ? 'text-[22px] sm:text-[26px]' : 'text-[18px] sm:text-[20px]'} font-semibold text-white`}>
          {service.title}
        </h3>
        <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-[#b0b8bc] sm:text-[15px]">
          {service.description}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onCta(service.type)}
        className="flex min-h-[40px] w-fit items-center gap-2 border border-white/20 px-3 text-[12.5px] font-semibold text-white transition-colors hover:border-[#c8102e] hover:bg-[#c8102e]"
      >
        {service.button}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </article>
  );
}

export default function Services() {
  const { openLead } = useLead();
  const { lang } = useLang();

  useEffect(() => applySeo({ ...t.meta.services, path: '/uslugi' }), [lang]);

  useEffect(() => {
    track(t.track.pageView, { page: 'services' });
  }, []);

  return (
    <div>
      <header className="border-b border-white/10">
        <div className="mx-auto max-w-[1240px] px-5 py-14 lg:px-8 lg:py-20">
          <div className="eyebrow">{t.services.marker}</div>
          <h1 className="mt-5 max-w-3xl text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em] text-white sm:text-[44px] lg:text-[54px]">
            {t.services.title}
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#b0b8bc] sm:text-[17px]">
            {t.services.subtitle}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1240px] space-y-14 px-5 py-14 lg:space-y-20 lg:px-8 lg:py-20">
        {t.services.sections.map((section, index) => (
          <section key={section.title} aria-labelledby={`services-section-${index}`}>
            <h2
              id={`services-section-${index}`}
              className={`border-l-2 border-[#c8102e] pl-4 font-semibold text-white ${
                index === 0 ? 'text-[25px] sm:text-[32px]' : 'text-[22px] sm:text-[26px]'
              }`}
            >
              {section.title}
            </h2>
            <div className={`mt-6 grid gap-4 ${index === 0 ? 'lg:grid-cols-2' : 'md:grid-cols-2'}`}>
              {section.items.map((service) => (
                <ServiceCard
                  key={service.title}
                  service={service}
                  primary={index === 0}
                  onCta={(type) => openLead({ type })}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="border-t border-white/10 bg-[#1f272b]">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-6 px-5 py-12 sm:flex-row sm:items-center lg:px-8 lg:py-16">
          <div>
            <h2 className="text-[22px] font-semibold text-white">{t.services.contactTitle}</h2>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#b0b8bc]">
              {t.services.contactText}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openLead({ type: 'general' })}
            className="flex min-h-[42px] shrink-0 items-center gap-2 bg-[#c8102e] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#a80d26]"
          >
            {t.services.contactButton}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
