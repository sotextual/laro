'use client';
// Everything below the wheel: the player card, trophies, club history, fan corner and recent events.
import { ArrowRight, ArrowUpRight, Flag, Heart, Sparkles, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { careerTrophies } from '@/lib/engine';
import { archetype, shirtNumber } from '@/lib/legacy';
import type { ClubStint } from '@/lib/player-career';
import type { Career, CareerEvent, Category, EventKind } from '@/lib/types';
import { Jersey, PixelBall } from '../art';
import { UnitedTeaser } from './news-desk';
import { pad } from './question';
import { TrophyCabinet } from './trophy-cabinet';

function PlayerCard({ state }: { state: Career }) {
  const { profile } = state;
  return (
    <section className="player-panel panel">
      <div className="player-top"><span className="eyebrow">PLAYER CARD</span><span className="rookie-tag">{state.rating || '—'} OVR</span></div>
      <div className="player-identity">
        <Jersey kit={state.kit} size={112} />
        <div>
          <div className="player-name pixel">HYUNG</div>
          <span className="player-position">{profile?.position ? `${profile.position} · #${shirtNumber(profile)}` : 'POSITION —'}</span>
          {profile?.stats.every((stat) => stat.value !== null) && <span className="player-role">{archetype(profile)}</span>}
          <div className="club-name">{profile?.club || 'Club not drawn'}</div>
          <span className="player-nationality">{profile?.nationality || 'Nationality —'}</span>
        </div>
      </div>
      <div className="six-stats">
        {profile?.stats.map((stat) => <div key={stat.key}><span>{stat.label.toUpperCase()}</span><b>{stat.value ?? '—'}</b><div><i style={{ width: `${stat.value || 0}%` }} /></div></div>)}
      </div>
      <div className="player-facts">
        <span>DEBUT <b>{profile?.debut || '—'}</b></span>
        <span>HEIGHT <b>{profile?.height || '—'}</b></span>
        <span>FOOT <b>{profile?.foot || '—'}</b></span>
        <span>SEASONS <b>{profile?.seasons || '—'}</b></span>
      </div>
    </section>
  );
}

function ClubHistory({ clubs }: { clubs: ClubStint[] }) {
  return (
    <section className="club-history panel">
      <h2>CLUB HISTORY</h2>
      {clubs.map((club, index) => (
        <div key={index}>
          <span className="club-index">{pad(index + 1)}</span>
          <div><b>{club.name}</b><span>{club.league} · {club.years || '—'} seasons</span></div>
          <span className="club-trophies">{club.lt || 0} league · {club.dc || 0} cups{club.euroWon?.length ? ` · ${club.euroWon.join(', ')}` : ''}</span>
        </div>
      ))}
    </section>
  );
}

const CONVERSATIONS: { category: Category; label: string; title: string; meaning: string }[] = [
  { category: 'Pop culture', label: 'TV & reactions', title: 'Grabe ang plot twist!', meaning: 'That plot twist is wild.' },
  { category: 'Barkada', label: 'The group chat', title: 'Game ka na ba?', meaning: 'Are you ready?' },
  { category: 'Lambing', label: 'Between you two', title: 'Miss na kita.', meaning: 'I miss you.' },
];

const EVENTS: Record<EventKind, { icon: LucideIcon; label: string; color?: string }> = {
  goal: { icon: Flag, label: 'GOAL', color: '#c5f46d' },
  training: { icon: Zap, label: 'TRAINING', color: '#72bfff' },
  match: { icon: Trophy, label: 'FULL TIME', color: '#b5a0ee' },
  transfer: { icon: ArrowUpRight, label: 'TRANSFER', color: '#ffd47d' },
  message: { icon: Heart, label: 'FROM SHELOMI', color: '#f69ab1' },
  rest: { icon: Sparkles, label: 'RECOVERY', color: '#7ed7bf' },
  award: { icon: Trophy, label: 'TROPHY' },
};

function EventCard({ event, latest }: { event: CareerEvent; latest: boolean }) {
  const { icon: Icon, label, color } = EVENTS[event.kind];
  return (
    <article className={`event-card panel ${latest ? 'latest' : ''}`}>
      <div className="event-meta"><span style={{ color }}><Icon size={13} />{label}</span><span>S{pad(event.season)} · DAY {pad(event.day)}</span></div>
      <h3>{event.title}</h3>
      <p>{event.detail}</p>
      <footer><span style={{ color }}>{event.reward}</span>{latest && <span className="latest-tag">LATEST</span>}</footer>
    </article>
  );
}

export function CareerDetails({ state, onOpenPhrases, onOpenNews }: { state: Career; onOpenPhrases: (category: Category) => void; onOpenNews?: () => void }) {
  const { profile, history } = state;
  return (
    <section className="career-details" aria-label="Career details">
      <aside className="career-right">
        <PlayerCard state={state} />
        <TrophyCabinet career={careerTrophies(profile)} allTime={state.trophies} />
      </aside>
      {!!profile?.clubs?.length && <ClubHistory clubs={profile.clubs} />}
      <section className="united-feature" aria-labelledby="united-title">
        <div className="united-masthead"><span>HYUNG’S CLUB</span><span>MANCHESTER UNITED</span><span>FAN CORNER</span></div>
        <div className="united-feature-body">
          <div>
            <span className="feature-kicker">OLD TRAFFORD · MATCHDAY</span>
            <h2 id="united-title">Manchester<br />United.</h2>
            <button className="primary-button" onClick={() => onOpenPhrases('Matchday')}>MATCHDAY TAGLISH<ArrowRight size={17} /></button>
          </div>
          <div className="united-scarf" aria-hidden="true"><span>UNITED</span><b>07</b><span>HYUNG</span></div>
        </div>
        {onOpenNews && <UnitedTeaser onOpen={onOpenNews} />}
      </section>
      <section className="culture-edit" aria-labelledby="culture-title">
        <div className="culture-heading"><span className="eyebrow">TAGLISH</span><h2 id="culture-title">Conversations</h2></div>
        <div className="culture-links">
          {CONVERSATIONS.map(({ category, label, title, meaning }, index) => (
            <button key={category} onClick={() => onOpenPhrases(category)}>
              <span className="culture-number">0{index + 1}</span>
              <div><small>{label}</small><h3>{title}</h3><p>{meaning}</p></div>
              <ArrowUpRight size={21} />
            </button>
          ))}
        </div>
      </section>
      <section className="story-section">
        <div className="section-heading"><h2 className="pixel">CAREER RECAP</h2></div>
        <div className="story-grid">
          {history.length
            ? history.slice(0, 3).map((event, index) => <EventCard key={event.id} event={event} latest={index === 0} />)
            : <div className="empty-story"><PixelBall size={24} /><p>You haven’t spun the wheel yet.</p></div>}
        </div>
      </section>
    </section>
  );
}
