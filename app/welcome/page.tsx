import type { Metadata } from 'next';
import { CATALOG } from '@/lib/catalog';
import { FamilyFooter, FamilyHeader } from './family';
import WaitlistForm from './waitlist-form';
import TrackView from './track-view';
import './family.css';
import './welcome.css';

export const metadata: Metadata = {
  title: 'Laro — learn Tagalog through play',
  description: 'A pixel-art football career game where every big moment is a Tagalog lesson, recorded by the person you are learning it for. Join the waitlist.',
};

// Real phrases from the game's built-in catalog, one from each kind of conversation.
const SAMPLES = ['galing', 'miss', 'tara', 'kilig', 'okay', 'ano']
  .map((id) => CATALOG.find((p) => p.id === id))
  .filter((p): p is (typeof CATALOG)[number] => !!p);

const STAGES = [
  { title: 'They teach', body: 'Your partner, your lola or your tita adds the phrases they actually say, recorded in their own voice.' },
  { title: 'You play', body: 'Spin your way through a football career: clubs, trophies, transfers and the odd plot twist.' },
  { title: 'Tagalog wins', body: 'Every big moment is a quick Tagalog question. Get it right and your player gets better.' },
];

export default function Welcome() {
  return (
    <div className="fam welcome">
      <TrackView page="landing" />
      <FamilyHeader links={[{ label: 'Play the demo', href: '/play' }, { label: 'How it works', href: '#how', wide: true }, { label: 'Code', href: 'https://github.com/sotextual/laro' }]} />
      <main>
        <section className="w-sky" id="start">
          <img src="/family/ball.webp" alt="A stitched leather football on grass in front of a volcano made of pleated blue satin" width={2400} height={840} />
          <h1>Learn your partner’s language by playing a game.</h1>
        </section>

        {/* The page below the photo is the rest of the pitch. */}
        <section className="w-pitch" aria-labelledby="how">
          <div className="w-lines">
            <svg className="w-pass" viewBox="0 0 1080 900" preserveAspectRatio="none" aria-hidden="true"><path d="M130 270C150 380 230 440 330 450M750 450C860 450 900 480 915 545" /></svg>
            <div className="w-kick">
              <p>
                Laro is a football career game where every big moment is a Tagalog lesson. The phrases can be recorded by the person you’re
                learning for, so you learn the Tagalog they actually speak.
              </p>
              <div className="f-row"><a className="f-btn" href="/play">Play the demo</a><a className="f-btn f-q" href="#join">Join the waitlist</a></div>
            </div>
            <h2 id="how" className="w-sr">How it works</h2>
            <ol className="w-team">
              {STAGES.map((s) => <li key={s.title}><b>{s.title}</b>{s.body}</li>)}
            </ol>
            <img className="w-spot" src="/family/wheel.webp" alt="A wheel of eight padded satin wedges in a chrome ring with an amber pointer" width={900} height={900} loading="lazy" />
          </div>
        </section>

        <section className="w-sheet f-pad" aria-labelledby="learn">
          <div className="w-learn">
            <h2 id="learn">The Tagalog people actually say</h2>
            <p className="f-lead">Not textbook sentences. The lambing, the group chat and the dinner table, with every word explained.</p>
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
            play, not homework.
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
      <FamilyFooter />
    </div>
  );
}
