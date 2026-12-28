'use client';
// The screens behind the navigation bar: phrasebook, locker room and Shelomi's studio.
import { ArrowRight, ArrowUpRight, BookOpen, Check, Copy, Headphones, Heart, LockKeyhole, Plus, Volume2 } from 'lucide-react';
import { careerTrophies, exerciseDifficulty } from '@/lib/engine';
import { shirtNumber } from '@/lib/legacy';
import type { Career, Category, Phrase, Review } from '@/lib/types';
import { Jersey, PixelHeart } from '../art';
import { CATEGORIES } from './phrase-editor';
import { TrophyCabinet } from './trophy-cabinet';
import { PageTitle } from './ui';

export type Filter = 'All' | Category;
const FILTERS: Filter[] = ['All', ...CATEGORIES];
const FILTER_LABELS: Partial<Record<Filter, string>> = { 'Pop culture': 'TV & pop culture', Barkada: 'Group chat' };

/** A phrase counts as practiced after three correct reviews in a row. */
const isPracticed = (review: Review) => review.streak >= 3;
function reviewCounts(state: Career) {
  const reviews = Object.values(state.reviews);
  return { reviewed: reviews.length, practiced: reviews.filter(isPracticed).length };
}

type PhrasebookProps = { state: Career; phrases: Phrase[]; filter: Filter; onFilter: (filter: Filter) => void; onOpen: (phrase: Phrase) => void };
export function Phrasebook({ state, phrases, filter, onFilter, onOpen }: PhrasebookProps) {
  const { reviewed, practiced } = reviewCounts(state);
  return <>
    <PageTitle eyebrow="TAGALOG" title="Phrasebook" />
    <div className="summary-strip">
      <div><b>{reviewed}</b><span>REVIEWED</span></div>
      <div><b>{practiced}</b><span>3 CORRECT REVIEWS</span></div>
      <div><b>{phrases.length}</b><span>TOTAL PHRASES</span></div>
    </div>
    <div className="filter-row">
      {FILTERS.map((name) => <button key={name} onClick={() => onFilter(name)} className={filter === name ? 'filter active' : 'filter'}>{FILTER_LABELS[name] || name}</button>)}
    </div>
    <div className="phrase-grid">
      {phrases.filter((phrase) => filter === 'All' || phrase.category === filter).map((phrase) => {
        const review = state.reviews[phrase.id];
        return (
          <button key={phrase.id} className="phrase-card panel" onClick={() => onOpen(phrase)}>
            <div>
              <span className={`category-tag ${phrase.category === 'Lambing' ? 'pink' : ''}`}>{phrase.category}</span>
              {review ? <span className="phrase-status"><Check size={13} /> {isPracticed(review) ? 'Practiced' : 'Reviewed'}</span> : <span className="phrase-status muted">New</span>}
            </div>
            <span className="phrase-level">{exerciseDifficulty(phrase, 'meaning').difficulty}</span>
            <h3>{phrase.phrase}</h3>
            <p>{phrase.meaning}</p>
            <footer><span><Volume2 size={13} />{phrase.audio ? 'Shelomi’s recording' : 'Device voice'}</span><ArrowUpRight size={17} /></footer>
          </button>
        );
      })}
    </div>
  </>;
}

const KITS = [
  { id: 'lime', name: 'Home', xp: 0, description: 'Green home kit.' },
  { id: 'blue', name: 'Away', xp: 150, description: 'Blue away kit.' },
  { id: 'rose', name: 'Pink', xp: 300, description: 'Pink alternate kit.' },
  { id: 'gold', name: 'Gold', xp: 600, description: 'Gold kit.' },
];

export function Locker({ state, busy, onEquip }: { state: Career; busy: boolean; onEquip: (kit: string) => void }) {
  const { profile, kit: worn, xp } = state;
  return <>
    <PageTitle eyebrow="KITS" title="Locker room" description="Unlock kits with XP." />
    <div className="locker-header panel">
      <Jersey kit={worn} size={130} />
      <div>
        <span className="eyebrow">{`HYUNG · #${profile?.position ? shirtNumber(profile) : 7}`}</span>
        <h2>{state.club}</h2>
        <p>{xp} career XP · {worn.charAt(0).toUpperCase() + worn.slice(1)} kit equipped</p>
      </div>
      <span className="outlined-tag">DIVISION {state.division}</span>
    </div>
    <TrophyCabinet career={careerTrophies(profile)} allTime={state.trophies} />
    <div className="kit-grid">
      {KITS.map((kit) => {
        const equipped = worn === kit.id, locked = xp < kit.xp;
        return (
          <div key={kit.id} className={`kit-card panel ${equipped ? 'equipped' : ''}`}>
            <span className="eyebrow">{kit.xp === 0 ? 'STARTER KIT' : `${kit.xp} XP UNLOCK`}</span>
            <Jersey kit={kit.id} size={170} />
            <h3>{kit.name}</h3>
            <p>{kit.description}</p>
            <button className={equipped ? 'secondary-button' : 'primary-button'} disabled={busy || locked || equipped} onClick={() => onEquip(kit.id)}>
              {equipped ? <><Check size={15} />Equipped</> : locked ? <><LockKeyhole size={14} />{kit.xp - xp} XP to go</> : <>Equip kit<ArrowRight size={15} /></>}
            </button>
          </div>
        );
      })}
    </div>
  </>;
}

type StudioProps = { state: Career; phrases: Phrase[]; ready: boolean; onEdit: (phrase: Phrase | 'new') => void; onCopyInvite: () => void };
export function Studio({ state, phrases, ready, onEdit, onCopyInvite }: StudioProps) {
  const { reviewed, practiced } = reviewCounts(state);
  return <>
    <PageTitle eyebrow="LESSONS" title="Shelomi’s studio" description="Add phrases, context, and voice recordings." />
    <div className="studio-banner panel">
      <div className="studio-heart"><PixelHeart size={35} /></div>
      <div><h2>Add a lesson.</h2><p>Record an existing phrase or add a new one.</p></div>
      <button className="primary-button" onClick={() => onEdit('new')} disabled={!ready}><Plus size={17} />Add a phrase</button>
    </div>
    <div className="studio-columns">
      <section className="panel studio-list">
        <div className="panel-heading"><h2>Your lesson collection</h2><span className="eyebrow">{phrases.length} PHRASES</span></div>
        {phrases.map((phrase) => (
          <div key={phrase.id} className="studio-row">
            <div className={`studio-phrase-icon ${phrase.audio ? 'recorded' : ''}`}><Volume2 size={17} /></div>
            <div><b>{phrase.phrase}</b><span>{phrase.category} · {phrase.audio ? 'Voice added' : 'Needs a recording'}</span></div>
            <button className="small-button" onClick={() => onEdit(phrase)}>{phrase.audio ? 'Edit voice' : 'Add voice'}<Plus size={12} /></button>
          </div>
        ))}
      </section>
      <aside>
        <div className="panel studio-tip">
          <Headphones size={24} />
          <h3>Voice recordings</h3>
          <p>Record the phrase, then explain its meaning and when to use it.</p>
          <p>Default audio uses a Filipino device voice when available. Your recording replaces it.</p>
        </div>
        <div className="panel studio-tip">
          <BookOpen size={23} />
          <h3>Hyung’s progress</h3>
          <p>{reviewed} phrases reviewed.<br />{practiced} recalled correctly at least three times in a row.</p>
          <div className="progress-track"><span style={{ width: `${reviewed / phrases.length * 100}%` }} /></div>
        </div>
        <div className="panel studio-tip">
          <Heart size={23} />
          <h3>Invite Hyung</h3>
          <p>An invite connects Hyung to this career as a learner. He also needs access to the app.</p>
          <button className="secondary-button" onClick={onCopyInvite}><Copy size={14} />Copy career invite</button>
        </div>
      </aside>
    </div>
  </>;
}
