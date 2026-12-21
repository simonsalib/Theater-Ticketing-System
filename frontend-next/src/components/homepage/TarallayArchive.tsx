'use client';
import React, { useMemo, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getImageUrl } from '@/utils/imageHelper';
import type { Event } from '@/types/event';
import PosterLightbox from './PosterLightbox';
import ShowPoster from './ShowPoster';
import YearWheel from './YearWheel';
import { eventKey, groupByYear } from './home-utils';
import { useTarallayPlays } from './useTarallayPlays';

/**
 * The team's history by year. Spin the wheel to a year and the plays staged that year appear beside it.
 * A poster carries all the details of its play, so tapping one shows it large and whole.
 */
const TarallayArchive: React.FC = () => {
  const { t } = useLanguage();
  const plays = useTarallayPlays();
  const groups = useMemo(() => (plays ? groupByYear(plays) : []), [plays]);
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState<Event | null>(null);

  if (plays === null) {
    return (
      <section className="hp-section hp-section--history" aria-busy="true" aria-label={t('hp.history.title')}>
        <div className="hp-wrap hp-archive">
          <div className="hp-wheel-skeleton" aria-hidden="true" />
        </div>
      </section>
    );
  }

  if (groups.length === 0) {
    return (
      <section className="hp-section hp-section--history" aria-labelledby="hp-archive-title">
        <div className="hp-wrap">
          <h2 id="hp-archive-title" className="hp-h2">{t('hp.history.title')}</h2>
          <p className="hp-section-sub">{t('tarallay.wheel.empty')}</p>
        </div>
      </section>
    );
  }

  const active = groups[Math.min(index, groups.length - 1)];

  return (
    <section className="hp-section hp-section--history" aria-labelledby="hp-archive-title">
      <div className="hp-wrap">
        <div className="hp-section-head">
          <div>
            <h2 id="hp-archive-title" className="hp-h2">{t('hp.history.title')}</h2>
            <p className="hp-section-sub">{t('tarallay.wheel.subtitle')}</p>
          </div>
        </div>

        <div className="hp-archive">
          <YearWheel key={groups.map((group) => group.year).join('-')} years={groups.map((group) => group.year)} onSettle={setIndex} />

          <div className="hp-archive-panel" key={active.year} aria-live="polite">
            <p className="hp-archive-year">{active.year}</p>
            <ul className="hp-archive-grid">
              {active.plays.map((play) => (
                <li key={eventKey(play)}>
                  <button type="button" className="hp-archive-poster" onClick={() => setOpened(play)} aria-label={`${t('tarallay.poster.open')}: ${play.title}`}>
                    <ShowPoster src={play.image ? getImageUrl(play.image) : null} className="hp-archive-img" alt={play.title} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <PosterLightbox play={opened} onClose={() => setOpened(null)} />
    </section>
  );
};

export default TarallayArchive;
