import type { Metadata } from 'next';
import { Mark } from '../welcome/family';
import '../welcome/family.css';
import './privacy.css';

export const metadata: Metadata = { title: 'Laro: privacy', description: 'What Laro saves when you play, who can see it, and how to have it deleted.' };

export default function Privacy() {
  return (
    <div className="fam privacy">
      <header className="f-head"><a className="f-me" href="/welcome"><Mark />Laro</a></header>
      <main className="f-pad">
        <h1>Privacy</h1>
        <p className="f-small f-soft">Last updated December 29, 2026. This covers the website and the iPhone app.</p>
        <section>
          <h2>What Laro saves</h2>
          <ul>
            <li><b>Your career.</b> Spins, answers, XP and phrase reviews are saved on our server so you can keep playing. You play as a guest, so we never ask for your name or email. A random code kept on your device tells us which career is yours.</li>
            <li><b>Phrases and recordings you add.</b> We save the text and audio you add in the studio. Laro uses the microphone only while you record, and sends the recording when you save the phrase.</li>
            <li><b>How the game is used.</b> We count things like games started, spins and quiz answers under a random ID for your device, without your name, email or IP address.</li>
            <li><b>The waitlist.</b> If you join it on the website, we save your email, your two answers and the link that brought you.</li>
          </ul>
        </section>
        <section>
          <h2>Who can see it</h2>
          <p>Anyone who joins with your career invite can see that career and play its phrases and recordings. We don’t sell what we save or use it for ads. Laro runs on Cloudflare and Vercel, which store or carry this data for us.</p>
        </section>
        <section>
          <h2>Deleting it</h2>
          <p>Deleting the app or clearing the site’s data removes the code from your device, but the career stays on our server. To have it deleted, <a href="https://github.com/sotextual/laro/issues">write to us on GitHub</a>. That page is public, so leave out anything private and we’ll arrange the rest with you.</p>
        </section>
      </main>
    </div>
  );
}
