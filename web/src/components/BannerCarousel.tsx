import { useEffect, useState } from 'react';
import { api, resolveImageUrl } from '../api/client';

interface Banner {
  id: string;
  imageUrl: string;
  title: string | null;
}

export default function BannerCarousel() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [page, setPage] = useState(0);

  useEffect(() => {
    api
      .get<Banner[]>('catalog/banners')
      .then(setBanners)
      .catch(() => setBanners([]));
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => setPage((p) => (p + 1) % banners.length), 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (banners.length === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div
        className="flex transition-transform duration-500"
        style={{ transform: `translateX(-${page * 100}%)` }}
      >
        {banners.map((banner) => (
          <div key={banner.id} className="relative aspect-[3/1] w-full flex-shrink-0">
            <img
              src={resolveImageUrl(banner.imageUrl) ?? ''}
              alt={banner.title ?? 'Promotional banner'}
              className="h-full w-full object-cover"
            />
            {banner.title && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <p className="absolute bottom-4 left-4 text-lg font-bold text-white sm:text-2xl">
                  {banner.title}
                </p>
              </>
            )}
          </div>
        ))}
      </div>
      {banners.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {banners.map((banner, i) => (
            <span
              key={banner.id}
              className={`h-1.5 rounded-full transition-all ${i === page ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
