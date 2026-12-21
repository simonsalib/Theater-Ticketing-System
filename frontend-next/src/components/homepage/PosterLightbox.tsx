'use client';
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useLanguage } from '@/contexts/LanguageContext';
import { getImageUrl } from '@/utils/imageHelper';
import type { Event } from '@/types/event';
import { bodyFont, displayFont } from './home-fonts';

interface PosterLightboxProps {
  play: Event | null;
  onClose: () => void;
}

/**
 * A play's poster, large and whole. The poster already carries the date, the venue and everything else,
 * so it is the play's details. It sits on the body so no section's clipping can cut it.
 */
const PosterLightbox: React.FC<PosterLightboxProps> = ({ play, onClose }) => {
  const { t } = useLanguage();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = play !== null;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!play) return null;

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    } else if (event.key === 'Tab') {
      // The close button is the only thing to reach, so focus stays on it.
      event.preventDefault();
      closeRef.current?.focus();
    }
  };

  return createPortal(
    <div
      className={`hp hp-lightbox ${displayFont.variable} ${bodyFont.variable}`}
      role="dialog"
      aria-modal="true"
      aria-label={play.title}
      onKeyDown={onKeyDown}
      onClick={onClose}
    >
      <button ref={closeRef} type="button" className="hp-round-btn hp-lightbox-close" onClick={onClose} aria-label={t('tarallay.lightbox.close')}>
        <FiX aria-hidden="true" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={getImageUrl(play.image)} alt={play.title} className="hp-lightbox-img" onClick={(event) => event.stopPropagation()} />
    </div>,
    document.body,
  );
};

export default PosterLightbox;
