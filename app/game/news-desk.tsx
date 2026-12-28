'use client';
// The Wire: Manchester United news drawn as a transit map. Each recurring name is a line,
// each story a station placed by time, so you can see at a glance what is building.
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { ELSEWHERE, ago, reaction, storylines, type Story, type Storyline, type Tone } from '@/lib/newsdesk';
import type { Headline } from '@/lib/united';
import { PageTitle } from './ui';

// Fetched once per page load and shared by the teaser and the full map.
let headlines: Promise<Headline[]> | null = null;
async function fetchHeadlines(): Promise<Headline[]> {
  try {
    const response = await fetch('/api/united');
    if (!response.ok) return [];
    const { items } = await response.json() as { items?: unknown };
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function useHeadlines() {
  const [items, setItems] = useState<Headline[]>([]);
  useEffect(() => {
    let mounted = true;
    headlines ||= fetchHeadlines();
    headlines.then((list) => { if (mounted) setItems(list); });
    return () => { mounted = false; };
  }, []);
  return items;
}

const countStories = (n: number) => `${n} ${n === 1 ? 'story' : 'stories'}`;

export function UnitedTeaser({ onOpen }: { onOpen: () => void }) {
  const lines = storylines(useHeadlines());
  const top = lines.find((line) => line.name !== ELSEWHERE) || lines[0];
  if (!top) return null;
  return (
    <button className="united-teaser" onClick={onOpen}>
      <span className="teaser-kicker"><i style={{ background: top.color }} />{`Biggest storyline · ${top.name} · ${countStories(top.stories.length)}`}</span>
      <b>{top.stories[top.stories.length - 1].title}</b>
      <span className="teaser-open">Open The Wire<ArrowRight size={16} /></span>
    </button>
  );
}

const HOUR = 36e5, DAY = 24 * HOUR, SEEN_KEY = 'laro-news-seen';

/** When the reader last looked (0 on a first visit, null until known). Staying four seconds counts as looking. */
function useLastSeen() {
  const [seen, setSeen] = useState<number | null>(null);
  useEffect(() => {
    let last = 0;
    try { last = Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server can't read this device's storage, so it has to wait for mount
    setSeen(last);
    const timer = setTimeout(() => {
      try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch { /* storage blocked */ }
    }, 4000);
    return () => clearTimeout(timer);
  }, []);
  return seen;
}

/** Places stories on the map: the last week at most, and never less than six hours wide. */
function timeScale(stories: Story[], now: number) {
  const oldest = Math.max(Math.min(...stories.map((story) => story.at)), now - 7 * DAY);
  const span = Math.max(now - oldest, 6 * HOUR);
  const position = (at: number) => `${3 + 91 * Math.max(0, Math.min(1, (at - oldest) / span))}%`;
  const days = Array.from({ length: Math.min(7, Math.floor(span / DAY)) }, (_, index) => index + 1).filter((day) => now - day * DAY >= oldest);
  return { position, days };
}

const TONE_SCORE: Record<Tone, number> = { good: 1, neutral: 0, bad: -1 };
const TONE_LABEL: Record<Tone, string> = { good: 'Good news', neutral: 'Developing', bad: 'Worrying' };
function fanMood(stories: Story[]) {
  const score = stories.reduce((sum, story) => sum + TONE_SCORE[story.tone], 0) / stories.length;
  if (score < -0.2) return { score, tl: 'Kinakabahan', en: 'NERVY', tone: 'bad' };
  if (score > 0.2) return { score, tl: 'Masaya', en: 'BUZZING', tone: 'good' };
  return { score, tl: 'Kalmado', en: 'STEADY', tone: 'neutral' };
}

const storyId = (link: string) => `story-${btoa(link).replace(/[^a-z0-9]/gi, '').slice(-20)}`;
const lineColor = (line: Storyline) => ({ '--line': line.color }) as CSSProperties;

export function NewsDesk() {
  const items = useHeadlines(), seen = useLastSeen();
  const [now] = useState(() => Date.now());
  const [activeName, setActiveName] = useState<string | null>(null);
  const [focusedLink, setFocusedLink] = useState<string | null>(null);
  if (!items.length) return <PageTitle eyebrow="MANCHESTER UNITED" title="The Wire" description="Connecting to BBC Sport…" />;

  const lines = storylines(items, now), active = lines.find((line) => line.name === activeName) || lines[0];
  const stories = lines.flatMap((line) => line.stories);
  const { position, days } = timeScale(stories, now), mood = fanMood(stories);
  const isNew = (story: Story) => !!seen && story.at > seen;

  function pick(name: string, link?: string) {
    setActiveName(name);
    setFocusedLink(link || null);
    if (link) requestAnimationFrame(() => document.getElementById(storyId(link))?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  return (
    <div className="wire">
      <PageTitle eyebrow="MANCHESTER UNITED" title="The Wire" description={`${stories.length} stories from BBC Sport, newest ${ago(Math.max(...stories.map((story) => story.at)), now)} ago. Names that keep coming back become lines.`} />
      <div className="wire-pulse">
        <div><b>{lines.filter((line) => line.name !== ELSEWHERE).length}</b><span>STORYLINES</span></div>
        <div><b>{seen ? stories.filter(isNew).length : '—'}</b><span>NEW SINCE YOU LOOKED</span></div>
        <div className={`wire-mood ${mood.tone}`}>
          <b lang="tl">{mood.tl}</b><span>{`FAN MOOD · ${mood.en}`}</span>
          <div className="mood-gauge" aria-hidden="true"><i style={{ left: `${50 + mood.score * 50}%` }} /></div>
        </div>
      </div>

      <section className="wire-map panel" aria-label="Storyline map">
        <div className="map-head"><span className="eyebrow">STORYLINE MAP</span><span className="map-hint">Tap a station</span></div>
        {lines.map((line) => (
          <div key={line.name} className={`map-row ${line === active ? 'active' : ''}`} style={lineColor(line)}>
            <button className="map-label" onClick={() => pick(line.name)} aria-pressed={line === active}><i />{line.name}<small>{line.stories.length}</small></button>
            <div className="map-track">
              <span className="map-rail" style={{ left: position(line.stories[0].at) }} />
              {line.stories.map((story) => (
                <button key={story.link} className={`map-stop ${story.tone} ${focusedLink === story.link ? 'focus' : ''} ${isNew(story) ? 'new' : ''}`} style={{ left: position(story.at) }} aria-label={`${story.title}, ${ago(story.at, now)} ago`} title={story.title} onClick={() => pick(line.name, story.link)} />
              ))}
            </div>
          </div>
        ))}
        <div className="map-axis" aria-hidden="true">
          <span className="map-axis-spacer" />
          <div>
            {days.map((day) => <span key={day} style={{ left: position(now - day * DAY) }}>{`${day}d`}</span>)}
            <span className="now" style={{ left: position(now) }}>NOW</span>
          </div>
        </div>
      </section>

      <section className="wire-line" aria-live="polite">
        <h2 style={lineColor(active)}><i />{active.name}<small>{`${countStories(active.stories.length)} over ${ago(active.stories[0].at, now)}`}</small></h2>
        <ol className="wire-stories">
          {[...active.stories].reverse().map((story, index) => {
            const tito = reaction(story, index);
            return (
              <li key={story.link} id={storyId(story.link)} className={`wire-story ${focusedLink === story.link ? 'focus' : ''}`} style={lineColor(active)}>
                <div className="story-meta"><span>{`${ago(story.at, now)} ago`}</span>{isNew(story) && <span className="story-new">NEW</span>}<span className={`story-tone ${story.tone}`}>{TONE_LABEL[story.tone]}</span></div>
                <a href={story.link} target="_blank" rel="noopener noreferrer"><h3>{story.title}</h3></a>
                {story.summary && <p>{story.summary}</p>}
                <div className="story-foot">
                  <span className="story-tito"><b lang="tl">{tito.tl}</b>{` ${tito.en}`}</span>
                  <a href={story.link} target="_blank" rel="noopener noreferrer" className="story-link">BBC Sport<ArrowUpRight size={15} /></a>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <p className="wire-credit">Headlines and summaries link to BBC Sport. Storylines, tone and the tito’s Taglish reactions are worked out in the app from the words in each story, so they can be wrong.</p>
    </div>
  );
}
