import React, { useEffect, useRef, useState } from 'react';
import { ShoppingBasket } from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  illustrationKey?: string;
  alt: string;
  className?: string;
  eager?: boolean;
  compact?: boolean;
}

const STUDIO_BG_BY_KEY: Record<string, string> = {
  hilsa: 'bg-[#EEF5F2]',
  rui: 'bg-[#EEF5F2]',
  prawn: 'bg-[#FBF3EE]',
  eggplant: 'bg-[#F5F2F7]',
  mango: 'bg-[#FBF7EB]',
  eggs: 'bg-[#F7F5EE]',
  mustard_oil: 'bg-[#FBF6E9]',
  rice: 'bg-[#F5F6F0]',
  polao_rice: 'bg-[#F5F6F0]',
  potato: 'bg-[#F6F3EC]',
  onion: 'bg-[#F9F1F3]',
  tomato: 'bg-[#FDF1EE]',
  okra: 'bg-[#EEF6EC]',
  spinach: 'bg-[#F8EFF2]',
  coconut: 'bg-[#EEF6EC]',
  guava: 'bg-[#F2F7EE]',
  beef: 'bg-[#FAF0F0]',
  chicken: 'bg-[#FBF4EC]',
  milk: 'bg-[#F2F7F4]',
  doi: 'bg-[#F8F1EC]',
  lentils: 'bg-[#FAF2EC]',
  turmeric: 'bg-[#FCF5E6]',
  tea: 'bg-[#EEF5EE]',
  bread: 'bg-[#F8F3EB]',
  dishwash: 'bg-[#EEF7F0]',
  garlic: 'bg-[#F6F5F0]',
  ghee: 'bg-[#FCF6E4]',
  honey: 'bg-[#FCF5E4]',
};

export function ProductVisual({
  imageUrl,
  illustrationKey = '',
  alt,
  className = '',
  eager = false,
  compact = false,
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const bgClass = STUDIO_BG_BY_KEY[illustrationKey] ?? 'bg-[#EAF3E9]';

  useEffect(() => {
    setImgFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden ${bgClass} ${className}`}>
        {!loaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-[#EAF3E9]"
          />
        )}
        <img
          ref={imgRef}
          src={imageUrl}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition-[transform,opacity,filter] duration-300 group-hover:scale-[1.03] ${
            loaded ? 'opacity-100 blur-0' : 'opacity-0 blur-[4px]'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#EAF3E9] px-2 text-center ${className}`}
      role="img"
      aria-label={alt}
    >
      <span
        className={`flex items-center justify-center rounded-xl bg-white/85 text-[#174D35] shadow-sm ${
          compact ? 'h-7 w-7' : 'h-11 w-11'
        }`}
      >
        <ShoppingBasket className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
      </span>
      {!compact && (
        <>
          <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#366A24]">
            FreshBasket
          </span>
          <span className="mt-0.5 line-clamp-2 max-w-[180px] text-xs font-semibold text-[#1C2922]">
            {alt}
          </span>
        </>
      )}
    </div>
  );
}
