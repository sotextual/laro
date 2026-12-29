// The iPhone app's starting point. It draws the same game as /play on the website, from files inside the app.
import './shell';
import { createRoot } from 'react-dom/client';
import { SplashScreen } from '@capacitor/splash-screen';
import Game from '../app/game';
import '../app/globals.css';
import '../app/world.css';

createRoot(document.getElementById('root')!).render(<Game />);
requestAnimationFrame(() => requestAnimationFrame(() => void SplashScreen.hide()));
