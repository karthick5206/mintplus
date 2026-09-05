import { useEffect, useState } from 'react';

const BANNERS = [
  {
    imageUrl: 'https://placehold.co/1200x400/DB261F/FFFFFF.png?text=Fresh+Groceries',
    title: 'Fresh groceries, delivered fast',
  },
  {
    imageUrl: 'https://placehold.co/1200x400/0382C7/FFFFFF.png?text=Up+to+30%25+Off',
    title: 'Up to 30% off snacks',
  },
  {
    imageUrl: 'https://placehold.co/1200x400/2E7D32/FFFFFF.png?text=Free+Delivery',
    title: 'Free delivery on your first order',
  },
];

export default function BannerCarousel() {
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setPage((p) => (p + 1) % BANNERS.length), 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl">
      <div
        className="flex transition-transform duration-500"
        style={{ transform: `translateX(-${page * 100}%)` }}
      >
        {BANNERS.map((banner) => (
          <div key={banner.title} className="relative aspect-[3/1] w-full flex-shrink-0">
            <img src={banner.imageUrl} alt={banner.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <p className="absolute bottom-4 left-4 text-lg font-bold text-white sm:text-2xl">{banner.title}</p>
          </div>
        ))}
      </div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
        {BANNERS.map((banner, i) => (
          <span
            key={banner.title}
            className={`h-1.5 rounded-full transition-all ${i === page ? 'w-4 bg-white' : 'w-1.5 bg-white/60'}`}
          />
        ))}
      </div>
    </div>
  );
}
