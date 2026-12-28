import { useEffect, useState } from 'react';

const STORAGE_KEY = 'laro-prefs-v2';

/** Settings kept on this device. Reduced motion follows the system setting on every visit. */
export function usePreferences() {
  const [speed, setSpeed] = useState(1);
  const [sound, setSound] = useState(true);
  const [music, setMusic] = useState(true);
  const [glasses, setGlasses] = useState(false);
  const [reduced, setReduced] = useState(false);

  // Read after mounting, because the server cannot see this device's settings.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const preferences = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- see above: only readable after mount
        setSpeed(preferences.speed || 1);
        setSound(preferences.sound !== false);
        setMusic(preferences.music !== false);
        setGlasses(!!preferences.glasses);
      } catch { /* unreadable settings: keep the defaults */ }
    }
    setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ speed, sound, music, glasses }));
  }, [speed, sound, music, glasses]);

  return { speed, setSpeed, sound, setSound, music, setMusic, glasses, setGlasses, reduced, setReduced };
}
export type Preferences = ReturnType<typeof usePreferences>;
