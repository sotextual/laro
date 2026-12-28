import { useCallback, useEffect, useRef, useState } from 'react';
import type { Phrase } from '@/lib/types';

/** Plays a phrase: Shelomi's recording if there is one, otherwise a Filipino device voice. */
export function usePhraseAudio(notify: (message: string) => void) {
  const [playing, setPlaying] = useState(false);
  const recording = useRef<HTMLAudioElement | null>(null);
  // Some browsers drop an utterance that nothing refers to, and then never report that it ended.
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);

  const silence = useCallback(() => {
    recording.current?.pause();
    window.speechSynthesis?.cancel();
  }, []);
  const stop = useCallback(() => { silence(); setPlaying(false); }, [silence]);
  useEffect(() => silence, [silence]);

  async function playRecording(url: string) {
    const audio = new Audio(url);
    recording.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => { setPlaying(false); notify('That recording could not be played. Try again.'); };
    try {
      await audio.play();
    } catch {
      setPlaying(false);
      notify('Tap Listen again to play the recording.');
    }
  }

  function speak(text: string) {
    if (!('speechSynthesis' in window)) {
      setPlaying(false);
      notify('This browser can’t read phrases aloud. Shelomi can add a recording in the studio.');
      return;
    }
    const voice = window.speechSynthesis.getVoices().find((v) => /^(fil|tl)(-|$)/i.test(v.lang));
    if (!voice) {
      setPlaying(false);
      notify('A Filipino device voice isn’t available here. Add a real recording in Shelomi’s studio');
      return;
    }
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = voice.lang;
    speech.voice = voice;
    speech.rate = 0.8;
    speech.onend = speech.onerror = () => setPlaying(false);
    utterance.current = speech;
    window.speechSynthesis.speak(speech);
  }

  async function play(phrase: Phrase) {
    silence();
    setPlaying(true);
    if (phrase.audio) await playRecording(phrase.audio);
    else speak(phrase.phrase);
  }

  return { playing, play, stop };
}
