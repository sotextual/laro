'use client';
import type { ReactNode } from 'react';
import { ArrowRight, Volume2 } from 'lucide-react';
import { nationalityLabels } from '@/lib/engine';
import type { Phrase } from '@/lib/types';
import { PhraseNotes } from './phrase-notes';
import { Modal, Switch } from './ui';
import type { Preferences } from './use-preferences';

const NATIONALITIES = nationalityLabels();
const QUICK_STARTS = [['Philippines', '🇵🇭'], ['South Korea', '🇰🇷']];

type RestartProps = { busy: boolean; error: string; country: string; onCountry: (country: string) => void; onRestart: (country: string) => void; onClose: () => void };
export function RestartDialog({ busy, error, country, onCountry, onRestart, onClose }: RestartProps) {
  return (
    <Modal title="Start a new career" onClose={() => { if (!busy) onClose(); }}>
      <p className="restart-copy">Your XP, kits, trophies and Tagalog progress all stay.</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button restart-go" disabled={busy} onClick={() => onRestart('')}>{busy ? 'STARTING…' : 'NEW CAREER'}<ArrowRight size={18} /></button>
      <p className="restart-or">or start as</p>
      <div className="restart-quick">
        {QUICK_STARTS.map(([name, flag]) => <button key={name} className="secondary-button" disabled={busy} onClick={() => onRestart(name)}><span aria-hidden="true">{flag}</span>{name}</button>)}
      </div>
      <label className="restart-label">
        ANY OTHER COUNTRY
        <select value={country} disabled={busy} onChange={(event) => { onCountry(event.target.value); if (event.target.value) onRestart(event.target.value); }}>
          <option value="">Choose a country…</option>
          {NATIONALITIES.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <button className="text-button" disabled={busy} onClick={onClose}>Keep playing this career</button>
    </Modal>
  );
}

type InviteProps = { busy: boolean; error: string; onJoin: () => void; onClose: () => void };
export function InviteDialog({ busy, error, onJoin, onClose }: InviteProps) {
  return (
    <Modal title="Join this career?" onClose={() => { if (!busy) onClose(); }}>
      <p className="restart-copy">You’ll play this shared career instead of your own. There’s no way to switch back in the game yet.</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary-button restart-go" disabled={busy} onClick={onJoin}>{busy ? 'JOINING…' : 'JOIN CAREER'}<ArrowRight size={18} /></button>
      <button className="text-button" disabled={busy} onClick={onClose}>Keep my own career</button>
    </Modal>
  );
}

function Setting({ name, hint, children }: { name: string; hint: string; children: ReactNode }) {
  return <div className="setting-row"><div><b>{name}</b><p>{hint}</p></div>{children}</div>;
}

type SettingsProps = { preferences: Preferences; canRestart: boolean; onToggleSound: () => void; onToggleMusic: () => void; onToggleGlasses: () => void; onHelp: () => void; onRestart: () => void; onClose: () => void };
export function SettingsDialog({ preferences, canRestart, onToggleSound, onToggleMusic, onToggleGlasses, onHelp, onRestart, onClose }: SettingsProps) {
  const { speed, setSpeed, sound, music, glasses, reduced, setReduced } = preferences;
  return (
    <Modal title="Settings" onClose={onClose}>
      <Setting name="Career speed" hint="Time between automatic spins.">
        <div className="segmented">{[1, 2].map((option) => <button key={option} className={speed === option ? 'active' : ''} onClick={() => setSpeed(option)}>{option}×</button>)}</div>
      </Setting>
      <Setting name="Game sounds" hint="Wheel ticks and result jingles."><Switch label="Game sounds" on={sound} onClick={onToggleSound} /></Setting>
      <Setting name="Music" hint="A different song for spinning, quizzes, goals and the wildcard."><Switch label="Music" on={music} onClick={onToggleMusic} /></Setting>
      <Setting name="Hyung glasses mode" hint="Bigger, calmer text with stronger contrast. Everyone in the world puts glasses on too."><Switch label="Hyung glasses mode" on={glasses} onClick={onToggleGlasses} /></Setting>
      <Setting name="Reduce motion" hint="Resolve spins without the animation."><Switch label="Reduce motion" on={reduced} onClick={() => setReduced(!reduced)} /></Setting>
      <div className="settings-action">
        <button className="secondary-button" onClick={onHelp}>How to play</button>
        <button className="secondary-button" disabled={!canRestart} onClick={onRestart}>Restart</button>
      </div>
      <a className="text-button" href="https://laro-coral.vercel.app/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
    </Modal>
  );
}

const HELP = [
  { title: 'Spin.', text: 'Each round asks a football question. The wheel picks the result and updates your career.' },
  { title: 'Learn.', text: 'Every attribute roll has a Tagalog question: get it right and that attribute goes up one point. Every first-try answer is worth 100 XP and gives you lucky spins (a rebound after a miss earns nothing), which lean the next wheels toward great outcomes. Get one wrong and you take a penalty shot at the moving keeper: hit the bullseye and you lose nothing, hit his body and you lose 100 XP, miss him and you lose 200.' },
  { title: 'Watch for plot twists.', text: 'Before every new club, a plot-twist wheel can tear up the plan and send you straight to a giant. Odds are generous on purpose: this is not a realistic game.' },
];
export function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="help-steps">
        {HELP.map(({ title, text }, index) => <div key={title}><span className="pixel">0{index + 1}</span><div><h3>{title}</h3><p>{text}</p></div></div>)}
      </div>
      <button className="primary-button" onClick={onClose}>Close<ArrowRight size={15} /></button>
    </Modal>
  );
}

export function PhraseDialog({ phrase, onListen, onClose }: { phrase: Phrase; onListen: () => void; onClose: () => void }) {
  return (
    <Modal title="Phrase details" onClose={onClose}>
      <span className="category-tag">{phrase.category}</span>
      <h2 className="detail-phrase">{phrase.phrase}</h2>
      <p className="detail-meaning">{phrase.meaning}</p>
      <button className="audio-button" onClick={onListen}><Volume2 size={17} />Listen<span className="voice-wave">▂▄▆▃▅▂</span></button>
      <PhraseNotes phrase={phrase} />
      <span className="eyebrow">{phrase.audio ? 'SHELOMI’S RECORDING' : 'FILIPINO DEVICE VOICE, WHEN AVAILABLE'}</span>
    </Modal>
  );
}
