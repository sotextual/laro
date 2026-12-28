'use client';
// The top of the play screen: the progress bar, then either the current round or the finished career.
import { useEffect, useState, type CSSProperties } from 'react';
import { RotateCcw, Settings2 } from 'lucide-react';
import { WILDCARDS } from '@/lib/engine';
import { archetype, moments, roundNote, shirtNumber, verdict } from '@/lib/legacy';
import type { SimProfile } from '@/lib/player-career';
import type { Career, CareerEvent, SpinQuestion } from '@/lib/types';
import { GLASSES, Sprite, Wheel } from '../art';
import { isPlotTwist, isWildcard, resultHeading } from './question';
import { GlassesButton } from './ui';

type HudProps = { state: Career; progress: number; glasses: boolean; onToggleGlasses: () => void; onSettings: () => void };
export function Hud({ state, progress, glasses, onToggleGlasses, onSettings }: HudProps) {
  const boost = state.boost || 0;
  return (
    <div className="hud">
      <div className="hud-progress" role="progressbar" aria-label="Career progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div>
      {boost > 0 && <span className="hud-luck" title="Lucky spins: the wheel leans toward good outcomes">{`LUCKY ×${boost}`}</span>}
      <span className="hud-xp" aria-label={`${state.xp} XP`}>{state.xp.toLocaleString()}</span>
      <GlassesButton on={glasses} onClick={onToggleGlasses} className="hud-gear glasses-button" />
      <button className="hud-gear" aria-label="Game settings" onClick={onSettings}><Settings2 size={22} /></button>
    </div>
  );
}

type CareerCardProps = { profile: SimProfile; trophies: Record<string, number>; glasses: boolean };
export function CareerCard({ profile, trophies, glasses }: CareerCardProps) {
  const highlights = moments(profile).slice(0, 3);
  return <>
    <section className="career-card" aria-label="Career card">
      <div className="career-card-overall">{profile.overall}</div>
      <h1>Hyung{glasses && <Sprite {...GLASSES} className="name-glasses" />}</h1>
      <div className="career-card-position">{profile.position} · #{shirtNumber(profile)}</div>
      <div className="career-card-role">{archetype(profile)}</div>
      <div className="career-card-verdict">{verdict(profile)}</div>
      <div className="career-card-totals">
        <div><b>{profile.goals || 0}</b><span>Goals</span></div>
        <div><b>{profile.assists || 0}</b><span>Assists</span></div>
      </div>
      <div className="career-card-trophies"><img src="/art/trophy.png" alt="Trophies" />{Object.values(trophies).reduce((sum, count) => sum + count, 0)}</div>
    </section>
    {highlights.length > 0 && <ul className="career-moments">{highlights.map((line) => <li key={line}>{line}</li>)}</ul>}
  </>;
}

type RoundProps = {
  question: SpinQuestion; result: CareerEvent | null; profile?: SimProfile;
  spinning: boolean; rotation: number; counterTarget: number; duration: number; reduced: boolean;
  wheelDisabled: boolean; onWheel: () => void;
};
export function Round({ question, result, profile, spinning, rotation, counterTarget, duration, reduced, wheelDisabled, onWheel }: RoundProps) {
  const revealed = spinning ? null : result, note = revealed && profile && roundNote(question.id, profile);
  return <>
    <div className="play-heading">
      {isWildcard(question)
        ? <h1 className="play-logo"><img src="/art/wildcard.png" alt="Wildcard" /></h1>
        : <>
          {isPlotTwist(question) && <p className="twist-kicker">PLOT TWIST</p>}
          <h1 className="game-title">{revealed ? resultHeading(question, revealed, profile) : question.prompt}</h1>
        </>}
      {revealed && <p className="play-reward" role="status">{revealed.reward.split(' · ')[0]}</p>}
      {note && <p className="play-note">{note}</p>}
    </div>
    <div className="wheel-playground">
      {isWildcard(question) ? <WildcardGrid drawing={spinning} picked={revealed?.optionIndex} />
        : question.presentation === 'counter' ? <Counter key={question.id} target={counterTarget} rolling={spinning} duration={duration} />
          : <Wheel key={question.id} question={question} rotation={rotation} spinning={spinning} onSpin={onWheel} disabled={wheelDisabled} reduced={reduced} duration={duration} />}
    </div>
  </>;
}

type PlayButtonsProps = {
  label: string; disabled: boolean; onPress: () => void;
  /** Auto-spin, speed and restart are hidden while the finished career card is showing. */
  showControls: boolean; ready: boolean; busy: boolean; auto: boolean; speed: number; canRestart: boolean;
  onToggleAuto: () => void; onToggleSpeed: () => void; onRestart: () => void;
};
/** One main button for spin, next and play again, so keyboard focus stays on it for the whole career. */
export function PlayButtons({ label, disabled, onPress, showControls, ready, busy, auto, speed, canRestart, onToggleAuto, onToggleSpeed, onRestart }: PlayButtonsProps) {
  return (
    <div className="play-cta">
      <button className="game-cta" onClick={onPress} disabled={disabled}>{label}</button>
      {showControls && (
        <div className="play-controls">
          <button className={`auto-toggle ${auto ? 'on' : ''}`} onClick={onToggleAuto} disabled={!ready} role="switch" aria-checked={auto}><span className="toggle-track"><span /></span><span>Auto-spin</span></button>
          <button className="speed-button" disabled={busy} onClick={onToggleSpeed} aria-label={`Spin speed ${speed}x. Click to change.`}>{speed}×</button>
          <button className="speed-button restart-chip" disabled={!canRestart} onClick={onRestart} aria-label="Start a new career" title="Start a new career"><RotateCcw size={20} /></button>
        </div>
      )}
    </div>
  );
}

const signed = (xp: number) => `${xp > 0 ? '+' : xp < 0 ? '−' : ''}${Math.abs(xp)}`;
function WildcardGrid({ drawing, picked }: { drawing: boolean; picked?: number }) {
  return (
    <div className="wildcard-grid" aria-label="Possible XP outcomes">
      {WILDCARDS.map((card, index) => <div key={card.label} style={{ '--i': index } as CSSProperties} className={`wildcard-tile ${card.xp < 0 ? 'loss' : ''} ${drawing ? 'drawing' : ''} ${picked === index ? 'picked' : ''}`}>{signed(card.xp)}</div>)}
    </div>
  );
}

/** Counts up to a career total, fast at first and slowing into the final number. */
function Counter({ target, rolling, duration }: { target: number; rolling: boolean; duration: number }) {
  const [value, setValue] = useState(0);
  if (!target && value) setValue(0);
  useEffect(() => {
    if (!target) return;
    let frame = 0, startedAt = 0;
    const step = (now: number) => {
      startedAt ||= now;
      const progress = rolling ? Math.min(1, (now - startedAt) / duration) : 1;
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, rolling, duration]);
  return <div className="counter-stage"><span className="eyebrow">CAREER TOTAL</span><strong className="pixel">{value.toLocaleString()}</strong><span>{rolling ? 'ROLLING…' : 'READY TO ROLL'}</span></div>;
}
