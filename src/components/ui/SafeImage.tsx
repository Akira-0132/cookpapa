'use client';

import React, { useState } from 'react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

const defaultFallback = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><rect width='100%' height='100%' fill='%23f3f4f6'/><g fill='%239ca3af'><rect x='20' y='20' width='56' height='36' rx='6' ry='6'/><circle cx='48' cy='72' r='6'/></g></svg>";

export default function SafeImage({ src, alt, fallbackSrc, className = '', ...rest }: SafeImageProps) {
  const [error, setError] = useState(false);

  const handleError = () => {
    setError(true);
  };

  const displaySrc = !error && src ? (src as string) : (fallbackSrc || defaultFallback);

  return (
    <img
      src={displaySrc}
      alt={alt || 'image'}
      onError={handleError}
      className={className}
      {...rest}
    />
  );
}


