'use client';
import React, { useState } from 'react';

interface ShowPosterProps {
  src: string | null;
  className?: string;
  priority?: boolean;
  /** Leave empty when the title is written next to the image; set it when the poster stands alone. */
  alt?: string;
}

/** Event image that falls back to a velvet panel when there is no image or it fails to load. */
const ShowPoster: React.FC<ShowPosterProps> = ({ src, className = '', priority = false, alt = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <div className={`hp-poster-fallback ${className}`} aria-hidden="true" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
};

export default ShowPoster;
