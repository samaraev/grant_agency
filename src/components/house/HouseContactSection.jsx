import { ArrowRight } from 'lucide-react';
import { t } from '@/lib/i18n';

export const HOUSE_PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-12 items-center justify-center gap-2 bg-[#7C313E] px-5 text-base font-semibold text-white transition-colors hover:bg-[#692833] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C313E] focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export default function HouseContactSection({ onContact }) {
  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{t.house.contactTitle}</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => onContact('owner_sell')} className={HOUSE_PRIMARY_BUTTON_CLASS}>
          {t.house.sellApartment}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onContact('buyer_buy')} className={HOUSE_PRIMARY_BUTTON_CLASS}>
          {t.house.buyInHouse}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => onContact('general')}
        className={`${HOUSE_PRIMARY_BUTTON_CLASS} mt-3 w-full`}
      >
        {t.house.contactUs}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}
