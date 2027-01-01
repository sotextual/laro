import type { Metadata } from 'next';
import { CATALOG } from '@/lib/catalog';
import { FamilyHeader } from './family';
import WaitlistForm from './waitlist-form';
import TrackView from './track-view';
import './family.css';
import './welcome.css';

export const metadata: Metadata = {
  title: 'Laro: learn Tagalog by playing a football game',
  description: 'A pixel-art football career game that teaches Tagalog. The phrases can be recorded by the person you’re learning it for. Join the waitlist.',
};

// Real phrases from the game's built-in catalog, one from each kind of conversation.
const SAMPLES = ['galing', 'miss', 'tara', 'kilig', 'okay', 'ano']
  .map((id) => CATALOG.find((p) => p.id === id))
  .filter((p): p is (typeof CATALOG)[number] => !!p);

const STAGES = [
  { title: 'They teach', body: 'Your partner, your lola or your tita records the phrases they use at home.' },
  { title: 'You play', body: 'Spin your way through a football career: clubs, trophies, transfers and the odd plot twist.' },
  { title: 'You learn', body: 'Each skill you spin comes with a quick Tagalog question. Get it right and the skill goes up.' },
];

export default function Welcome() {
  return (
    <div className="fam welcome">
      <TrackView page="landing" />
      <FamilyHeader links={[{ label: 'Phrases', href: '#learn' }, { label: 'How it works', href: '#how', wide: true }, { label: 'GitHub ↗', href: 'https://github.com/sotextual/laro' }]} />
      <main>
        <section className="w-sky" id="start">
          <div className="w-kick">
            <h1>Play football.<br /><em>Learn Tagalog.</em></h1>
            <p>Build a football career one phrase at a time. Learn everyday Tagalog in the voice of someone you love.</p>
            <div className="f-row">
              <a className="f-btn" href="/play"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M1 1v14l12-7z" /></svg> Play the demo</a>
              <a className="f-btn f-q" href="#join">Join the waitlist</a>
            </div>
          </div>
          <figure>
            <img src="/family/ball.webp" alt="A stitched leather football on grass in front of a blue satin volcano" width={2400} height={840} />
            <figcaption><b lang="tl">Tara!</b> Let’s go!</figcaption>
          </figure>
        </section>

        <section className="w-pitch" aria-labelledby="how">
          <h2 id="how">How it works</h2>
          <ol className="w-team">
            {STAGES.map((s) => <li key={s.title}><b>{s.title}</b>{s.body}</li>)}
          </ol>
        </section>

        <section className="w-sheet f-pad" aria-labelledby="learn">
          <div className="w-learn">
            <h2 id="learn">The Tagalog people actually say</h2>
            <p className="f-lead">You’ll learn what gets said in the group chat, at the dinner table and during lambing, with every word explained.</p>
            <figure>
              <img className="w-game" src="/family/game.png" alt="The game: a pixel-art career wheel asking “What position?” over a football pitch under a volcano" width={394} height={870} loading="lazy" />
              <figcaption className="f-small f-soft">The game itself is pixel art. Position, height, clubs and goals all come off the wheel.</figcaption>
            </figure>
          </div>
          <ol className="w-phrases">
            {SAMPLES.map((p) => <li key={p.id}><b lang="tl">{p.phrase}</b><span>{p.meaning}</span></li>)}
          </ol>
        </section>

        <section className="f-sec f-pad" aria-labelledby="why">
          <h2 id="why">Why we’re building it</h2>
          <p className="f-lead">
            Laro started as a gift: a game a Filipina made so her partner could follow her family’s jokes, her lola’s questions and the
            lambing in between. We think many people learning Tagalog are doing it for someone they love, and that it should feel like
            playing.
          </p>
        </section>

        <section className="f-sec f-pad" aria-labelledby="join-title" id="join">
          <div className="w-join">
            <h2 id="join-title">Be one of the first to play</h2>
            <p className="f-lead">We’re inviting a small group of couples and families to the beta.</p>
            <WaitlistForm />
          </div>
          <p className="f-small f-soft">© 2026 Laro. Made with lambing.</p>
        </section>
      </main>
    </div>
  );
}
