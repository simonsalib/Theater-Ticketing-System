'use client';
import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import TarallayArchive from '@/components/homepage/TarallayArchive';
import { bodyFont, displayFont } from '@/components/homepage/home-fonts';
import '@/components/homepage/home.css';

/** The theater team's own page: who we are, and every play we have staged, year by year. */
export default function TarallayTeamPage() {
  const { t } = useLanguage();

  return (
    <div className={`hp ${displayFont.variable} ${bodyFont.variable}`}>
      <section className="hp-hero hp-team-hero" aria-labelledby="hp-team-title">
        <div className="hp-hero-inner hp-hero-inner--solo">
          <div className="hp-hero-copy">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/tarallay-logo.png" alt={t('hp.logo.alt')} width={351} height={498} className="hp-logo" />
            <h1 id="hp-team-title" className="hp-title">{t('tarallay.page.title')}</h1>
            <p className="hp-lede">{t('tarallay.page.lede')}</p>
            <div className="hp-cta">
              <Link href="/" className="hp-btn hp-btn--ghost">{t('tarallay.page.back')}</Link>
            </div>
          </div>
        </div>
      </section>

      <TarallayArchive />
    </div>
  );
}
