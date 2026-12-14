import React, { useState, useEffect } from 'react';
import { Store, Package } from 'lucide-react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackType?: 'shop' | 'product' | 'category';
  fallbackLabel?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  alt = '',
  className = '',
  fallbackType = 'product',
  fallbackLabel,
  ...rest
}) => {
  const [hasError, setHasError] = useState(!src);

  useEffect(() => {
    setHasError(!src);
  }, [src]);

  if (hasError || !src) {
    const Icon = fallbackType === 'shop' ? Store : Package;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#161925] via-[#12141f] to-[#0b0c10] text-gold-400/50 select-none ${className}`}
        role="img"
        aria-label={alt || fallbackLabel || 'Image preview'}
      >
        <Icon className="w-8 h-8 mb-1.5 opacity-60" strokeWidth={1.5} />
        {(fallbackLabel || alt) && (
          <span className="text-[10px] uppercase tracking-[0.2em] text-ivory-300/50 px-3 text-center line-clamp-1 font-medium">
            {fallbackLabel || alt}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
};
