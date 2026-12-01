import { useState } from 'react';
import { Image } from '@/components/ui/image';
import { t } from '@/lib/i18n';
import { uniqueStrings } from '@/lib/houseDetails';

export default function HouseImageGallery({ address, photos, title }) {
  const [failedPhotos, setFailedPhotos] = useState([]);
  const [activePhoto, setActivePhoto] = useState(null);
  const visiblePhotos = uniqueStrings(photos).filter((photo) => !failedPhotos.includes(photo));
  const currentPhoto = visiblePhotos.includes(activePhoto) ? activePhoto : visiblePhotos[0];

  if (!currentPhoto) return null;

  return (
    <section className="mt-10" aria-label={title}>
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_180px]">
        <div className="aspect-[16/10] w-full overflow-hidden border border-border bg-muted">
          <Image
            src={currentPhoto}
            alt={`${address} — ${title.toLocaleLowerCase()}`}
            className="h-full w-full object-cover"
            onError={() =>
              setFailedPhotos((current) =>
                current.includes(currentPhoto) ? current : [...current, currentPhoto]
              )
            }
          />
        </div>
        {visiblePhotos.length > 1 ? (
          <div className="grid grid-cols-4 gap-3 lg:grid-cols-1">
            {visiblePhotos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                onClick={() => setActivePhoto(photo)}
                className={`aspect-[4/3] overflow-hidden border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C313E] ${
                  photo === currentPhoto ? 'border-[#7C313E]' : 'border-border hover:border-foreground/30'
                }`}
                aria-label={`${title} ${index + 1}`}
                aria-pressed={photo === currentPhoto}
              >
                <Image
                  src={photo}
                  alt={`${t.common.photoAlt} ${address}, ${index + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                  onError={() =>
                    setFailedPhotos((current) =>
                      current.includes(photo) ? current : [...current, photo]
                    )
                  }
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
