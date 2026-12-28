'use client';
import { useState } from 'react';
import { AWARDS } from '@/lib/engine';
import { PixelTrophy } from '../art';

type Counts = Record<string, number>;
const SHELVES = [AWARDS.slice(0, 4), AWARDS.slice(4, 8), AWARDS.slice(8)];
const TABS = [['career', 'This career'], ['all', 'All careers']] as const;

/** Shelves for every award, for the career you are playing or all of them. */
export function TrophyCabinet({ career, allTime }: { career: Counts; allTime: Counts }) {
  const [scope, setScope] = useState<'career' | 'all'>('career');
  const counts = scope === 'career' ? career : allTime;
  const total = Object.values(counts).reduce((sum, count) => sum + (count || 0), 0);
  return (
    <section className="cabinet" aria-label="Trophy cabinet">
      <div className="cabinet-head">
        <h2 className="pixel">Trophy cabinet</h2>
        <div className="cabinet-tabs" role="tablist" aria-label="Which trophies">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={scope === id} className={scope === id ? 'on' : ''} onClick={() => setScope(id)}>{label}</button>)}
        </div>
      </div>
      <p className="cabinet-total"><b>{total}</b>{scope === 'career' ? ' won in the career you’re playing now' : ' won across every career'}</p>
      <div className="cabinet-glass">
        {SHELVES.map((shelf, index) => (
          <div key={index} className="cabinet-shelf">
            {shelf.map((award) => {
              const count = counts[award.id] || 0;
              return (
                <div key={award.id} className={`cabinet-slot ${count ? 'won' : ''}`} title={`${award.name}: ${count}`}>
                  <div className="cabinet-trophy"><PixelTrophy size={count ? 46 : 38} />{count > 0 && <b>{`×${count}`}</b>}</div>
                  <span>{award.label}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
