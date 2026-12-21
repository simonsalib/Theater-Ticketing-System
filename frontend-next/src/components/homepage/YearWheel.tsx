'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useLanguage } from '@/contexts/LanguageContext';
import { easeOutCubic, nearestIndex, normalizeDelta, pointerAngle, rotationFor } from './year-wheel-math';

interface YearWheelProps {
  /** One label per stop on the wheel, in the order they are placed clockwise from the top. */
  years: number[];
  /** The stop at the top when the wheel first appears. */
  initialIndex?: number;
  /** Called when the wheel has come to rest on a year. */
  onSettle: (index: number) => void;
}

/** A pointer that stays this close to where it went down is a click, not a spin. */
const CLICK_SLOP_PX = 6;
/** How long the last movement counts toward the flick speed. */
const FLICK_WINDOW_MS = 110;
/** How far a flick carries on, in milliseconds of travel at the release speed. */
const FLICK_CARRY_MS = 260;

interface Drag {
  pointerId: number;
  centerX: number;
  centerY: number;
  lastAngle: number;
  startX: number;
  startY: number;
  travelled: number;
  samples: { time: number; rotation: number }[];
  /** The year label under the pointer when it went down, if any. */
  label: number | null;
}

/**
 * A wheel with one year on each stop. Drag it round, flick it, click a year, press the arrow buttons or use the
 * arrow keys. It eases to the nearest year and reports it once it has stopped.
 *
 * The turning is driven straight on the element (a CSS variable) so a spin does not re-render React every frame.
 */
const YearWheel: React.FC<YearWheelProps> = ({ years, initialIndex = 0, onSettle }) => {
  const { t } = useLanguage();
  const count = years.length;
  const step = 360 / Math.max(count, 1);

  // Where the wheel starts. Afterwards the turning is set straight on the element, so this never changes.
  const [startRotation] = useState(() => -initialIndex * step);
  const discRef = useRef<HTMLDivElement>(null);
  const rotation = useRef(startRotation);
  const frame = useRef<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const [liveIndex, setLiveIndex] = useState(initialIndex);
  const [settledIndex, setSettledIndex] = useState(initialIndex);

  const turnTo = useCallback(
    (degrees: number) => {
      rotation.current = degrees;
      discRef.current?.style.setProperty('--rot', `${degrees}deg`);
      const index = nearestIndex(degrees, step, count);
      setLiveIndex((previous) => (previous === index ? previous : index));
    },
    [count, step],
  );

  const stopAnimation = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);

  /** Eases the wheel to a rotation that has a year at the top, then reports that year. */
  const settleAt = useCallback(
    (target: number) => {
      stopAnimation();
      const from = rotation.current;
      const finish = () => {
        turnTo(target);
        const index = nearestIndex(target, step, count);
        setSettledIndex(index);
        onSettle(index);
      };

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const distance = Math.abs(target - from);
      if (reduceMotion || distance < 0.5) {
        finish();
        return;
      }

      const duration = Math.min(1200, 380 + distance * 3);
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        turnTo(from + (target - from) * easeOutCubic(progress));
        if (progress < 1) {
          frame.current = requestAnimationFrame(tick);
        } else {
          frame.current = null;
          finish();
        }
      };
      frame.current = requestAnimationFrame(tick);
    },
    [count, onSettle, step, stopAnimation, turnTo],
  );

  /** One stop onwards (1) or back (-1), always turning the same way round. */
  const goBy = useCallback(
    (direction: 1 | -1) => {
      const resting = rotationFor(nearestIndex(rotation.current, step, count), step, rotation.current);
      settleAt(resting - direction * step);
    },
    [count, settleAt, step],
  );

  useEffect(() => stopAnimation, [stopAnimation]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    stopAnimation();
    const box = event.currentTarget.getBoundingClientRect();
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const label = (event.target as HTMLElement).closest<HTMLElement>('[data-index]');
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      centerX,
      centerY,
      lastAngle: pointerAngle(event.clientX, event.clientY, centerX, centerY),
      startX: event.clientX,
      startY: event.clientY,
      travelled: 0,
      samples: [{ time: event.timeStamp, rotation: rotation.current }],
      label: label ? Number(label.dataset.index) : null,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const angle = pointerAngle(event.clientX, event.clientY, current.centerX, current.centerY);
    const delta = normalizeDelta(angle - current.lastAngle);
    current.lastAngle = angle;
    current.travelled = Math.max(current.travelled, Math.hypot(event.clientX - current.startX, event.clientY - current.startY));
    turnTo(rotation.current + delta);
    current.samples.push({ time: event.timeStamp, rotation: rotation.current });
    while (current.samples.length > 2 && event.timeStamp - current.samples[0].time > FLICK_WINDOW_MS) current.samples.shift();
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);

    // A tap on a year turns the wheel to it.
    if (current.travelled < CLICK_SLOP_PX && current.label !== null && event.type === 'pointerup') {
      settleAt(rotationFor(current.label, step, rotation.current));
      return;
    }

    // Otherwise carry on at the speed the pointer let go with, then come to rest on the nearest year.
    const first = current.samples[0];
    const last = current.samples[current.samples.length - 1];
    const elapsed = last.time - first.time;
    const held = event.timeStamp - last.time > FLICK_WINDOW_MS;
    const speed = elapsed > 0 && !held ? (last.rotation - first.rotation) / elapsed : 0;
    const projected = rotation.current + speed * FLICK_CARRY_MS;
    settleAt(rotationFor(nearestIndex(projected, step, count), step, projected));
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Left and down go to an older year, right and up to a newer one, like a timeline.
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      goBy(1);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      goBy(-1);
    }
  };

  return (
    <div className="hp-wheel-block">
      <div className="hp-wheel-stage">
        <span className="hp-wheel-pointer" aria-hidden="true" />
        <div
          className="hp-wheel"
          role="slider"
          tabIndex={0}
          aria-label={t('tarallay.wheel.label')}
          aria-valuemin={1}
          aria-valuemax={count}
          aria-valuenow={settledIndex + 1}
          aria-valuetext={String(years[settledIndex] ?? '')}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onKeyDown={onKeyDown}
        >
          <div ref={discRef} className="hp-wheel-disc" style={{ '--rot': `${startRotation}deg` } as React.CSSProperties}>
            <span className="hp-wheel-ticks" aria-hidden="true" />
            {years.map((year, index) => (
              <span
                key={year}
                data-index={index}
                className={index === liveIndex ? 'hp-wheel-year is-on' : 'hp-wheel-year'}
                style={{ '--a': `${index * step}deg` } as React.CSSProperties}
                aria-hidden="true"
              >
                <span>{year}</span>
              </span>
            ))}
          </div>
          <div className="hp-wheel-hub" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/tarallay-logo.png" alt="" width={351} height={498} />
          </div>
        </div>
      </div>

      <div className="hp-wheel-controls">
        <button type="button" className="hp-round-btn" onClick={() => goBy(1)} aria-label={t('tarallay.wheel.older')}>
          <FiChevronLeft aria-hidden="true" />
        </button>
        <p className="hp-wheel-hint">{t('tarallay.wheel.hint')}</p>
        <button type="button" className="hp-round-btn" onClick={() => goBy(-1)} aria-label={t('tarallay.wheel.newer')}>
          <FiChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default YearWheel;
