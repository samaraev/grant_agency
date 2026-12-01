import { useState } from 'react';
import { uniqueStrings } from '@/lib/houseDetails';

export default function HouseVideos({ videos, title, address }) {
  const [failedVideos, setFailedVideos] = useState([]);
  const availableVideos = uniqueStrings(videos)
    .filter((video) => !failedVideos.includes(video));

  if (!availableVideos.length) return null;

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
      <div className="mt-4 grid gap-4">
        {availableVideos.map((video) => (
          <video
            key={video}
            src={video}
            controls
            preload="none"
            playsInline
            className="aspect-video w-full border border-border bg-black"
            aria-label={`${title}: ${address}`}
            onError={() =>
              setFailedVideos((current) =>
                current.includes(video) ? current : [...current, video]
              )
            }
          >
            {title}
          </video>
        ))}
      </div>
    </section>
  );
}
