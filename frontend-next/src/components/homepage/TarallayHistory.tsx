'use client';
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useLanguage } from '@/contexts/LanguageContext';
import { getImageUrl } from '@/utils/imageHelper';
import type { Event } from '@/types/event';
import PosterLightbox from './PosterLightbox';
import ShowPoster from './ShowPoster';
import { eventKey } from './home-utils';
import { useTarallayPlays } from './useTarallayPlays';

const SKELETON_ITEMS = [0, 1, 2].map((key) => <li key={key} className="hp-history-item hp-history-item--skeleton" aria-hidden="true" />);

/** The theater team's own plays, newest first. Every poster is shown whole, never cropped. */
const TarallayHistory: React.FC = () => {
  const { t, isRTL } = useLanguage();
  const plays = useTarallayPlays();
  const [opened, setOpened] = useState<Event | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // "Forward" follows the reading direction, which is leftward in Arabic.
  const scrollPage = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({
      left: direction * (isRTL ? -1 : 1) * list.clientWidth * 0.8,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  // Nothing to show once loading is over: leave the section out.
  if (plays !== null && plays.length === 0) return null;

  return (
    <section className="hp-section hp-section--history" aria-labelledby="hp-history-title">
      <div className="hp-wrap">
        <div className="hp-section-head">
          <div>
            <h2 id="hp-history-title" className="hp-h2">{t('hp.history.title')}</h2>
            <p className="hp-section-sub">{t('hp.history.subtitle')}</p>
            <Link href="/tarallay" className="hp-link hp-history-more">{t('hp.history.archive')}</Link>
          </div>
          {plays !== null && plays.length > 1 ? (
            <div className="hp-history-nav">
              <button type="button" className="hp-round-btn" onClick={() => scrollPage(-1)} aria-label={t('hp.history.back')}>
                {isRTL ? <FiChevronRight aria-hidden="true" /> : <FiChevronLeft aria-hidden="true" />}
              </button>
              <button type="button" className="hp-round-btn" onClick={() => scrollPage(1)} aria-label={t('hp.history.forward')}>
                {isRTL ? <FiChevronLeft aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
              </button>
            </div>
          ) : null}
        </div>

        <ul className="hp-history" ref={listRef} aria-busy={plays === null}>
          {plays === null
            ? SKELETON_ITEMS
            : plays.map((play) => (
                <li key={eventKey(play)} className="hp-history-item">
                  <button type="button" className="hp-history-link" onClick={() => setOpened(play)} aria-label={`${t('tarallay.poster.open')}: ${play.title}`}>
                    <ShowPoster src={play.image ? getImageUrl(play.image) : null} className="hp-history-img" alt={play.title} />
                  </button>
                </li>
              ))}
        </ul>
      </div>

      <PosterLightbox play={opened} onClose={() => setOpened(null)} />
    </section>
  );
};

export default TarallayHistory;
