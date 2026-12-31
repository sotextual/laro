'use client';
// The game screen. This file owns the round: spin, quiz, penalty shot, next. The server decides every
// result; the browser animates it. What each screen looks like lives in ./game/.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, CircleCheck, Settings2, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { recallGap } from '@/lib/analytics';
import { arcade, type Mood } from '@/lib/arcade';
import { CATALOG } from '@/lib/catalog';
import { getSpinQuestion, initialCareer, isCareerComplete, type ShotResult } from '@/lib/engine';
import { GLASSES_OFF, GLASSES_ON } from '@/lib/lines';
import { quizView } from '@/lib/quiz';
import { inApp, siteOrigin } from '@/lib/shell';
import type { CareerEvent, Category, Phrase, SpinQuestion } from '@/lib/types';
import { landingRotation } from '@/lib/wheel';
import { PixelBall } from './art';
import { CareerDetails } from './game/career-details';
import { HelpDialog, InviteDialog, PhraseDialog, RestartDialog, SettingsDialog } from './game/dialogs';
import { Lesson } from './game/lesson';
import { NewsDesk } from './game/news-desk';
import { PhraseEditor } from './game/phrase-editor';
import { CareerCard, Hud, PlayButtons, Round } from './game/play-stage';
import { errorMessage, isPlotTwist, isWildcard, paintQuestion, type View } from './game/question';
import { Scene, type SceneMode } from './game/scene';
import { Locker, Phrasebook, Studio, type Filter } from './game/screens';
import { GlassesButton, NavIcon } from './game/ui';
import { acceptInvite, useCareer } from './game/use-career';
import { usePhraseAudio } from './game/use-phrase-audio';
import { usePreferences } from './game/use-preferences';
import { startTracking, track } from './track';

type Dialog = 'settings' | 'help' | 'restart' | 'invite';
const AUTO_CONTINUE_SECONDS = 6;
const VIEW_TITLES: Record<Exclude<View, 'career'>, string> = { phrasebook: 'PHRASEBOOK', locker: 'LOCKER ROOM', news: 'THE WIRE', studio: 'THE STUDIO' };
const NAVIGATION: [View, string][] = [['career', 'Play'], ['phrasebook', 'Phrases'], ['locker', 'Kits and career stats'], ['news', 'United news']];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Game() {
  const { snapshot, readLatest, setSnapshot, load, request, act } = useCareer();
  const preferences = usePreferences();
  const { speed, setSpeed, sound, setSound, music, setMusic, glasses, setGlasses, reduced } = preferences;
  const online = useOnline();

  const [view, setView] = useState<View>('career');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [openPhrase, setOpenPhrase] = useState<Phrase | null>(null);
  const [editing, setEditing] = useState<Phrase | 'new' | null>(null);
  const [filter, setFilter] = useState<Filter>('All');
  const [restartCountry, setRestartCountry] = useState('');
  const [invite, setInvite] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // The round being played. `result` stays on screen until the player moves on.
  const [spinning, setSpinning] = useState(false);
  const [spunQuestion, setSpunQuestion] = useState<SpinQuestion | null>(null);
  const [rotation, setRotation] = useState(0);
  const [counterTarget, setCounterTarget] = useState(0);
  const [result, setResult] = useState<CareerEvent | null>(null);
  const [auto, setAuto] = useState(false);

  // The quiz after a round.
  const [tiles, setTiles] = useState<number[]>([]);
  const [countdown, setCountdown] = useState(AUTO_CONTINUE_SECONDS);
  const [countdownPaused, setCountdownPaused] = useState(false);

  const [busy, setBusy] = useState(false);
  const [answerBusy, setAnswerBusy] = useState(false);
  // State updates wait for the next render, so only a ref can stop a double tap from sending two requests.
  const locked = useRef(false);

  const audio = usePhraseAudio(setNotice);

  const state = snapshot?.state || initialCareer(), phrases = snapshot?.phrases || CATALOG;
  const { pending, profile } = state;
  const question = paintQuestion(spunQuestion || getSpinQuestion(state, phrases));
  const complete = isCareerComplete(state), ready = !!snapshot, canRestart = ready && !busy && !answerBusy;
  const pendingPhrase = phrases.find((phrase) => phrase.id === pending?.phraseId);
  const lesson = pending && pendingPhrase && view === 'career' && !spinning && !result
    ? { challenge: pending, phrase: pendingPhrase, quiz: quizView(pending, pendingPhrase) }
    : null;
  const lessonOpen = !!lesson, lessonSolved = !!lesson?.challenge.solved;
  const spinDuration = reduced ? 90 : (auto ? 1500 : 2300) / speed;

  // Some questions can't say how many rounds remain, so the bar keeps its last known value.
  const [lastProgress, setLastProgress] = useState(0), answered = state.builder?.choices.length || 0;
  const progress = complete ? 100
    : question.remaining === undefined ? lastProgress
      : Math.round(answered / Math.max(1, answered + question.remaining) * 100);
  if (progress !== lastProgress) setLastProgress(progress);

  const finishedProfile = complete && !result ? profile : undefined;
  const specialRound = isWildcard(question) || isPlotTwist(question);
  const [workspaceHeight, setWorkspaceHeight] = useState(0);
  useReturnToWheel(lessonOpen, view);
  useScrollLock(lessonOpen || !!dialog || !!openPhrase || !!editing);

  // Open the saved career. An invite in the address would replace it, so ask first.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const first = await load();
        trackFirstPlay(first.state.spins > 0);
        const invited = new URLSearchParams(location.search).get('join');
        if (!mounted || !invited) return;
        if (invited === first.invite) {
          history.replaceState(null, '', '/');
          setNotice('That’s your own invite. Send it to a friend.');
        } else {
          setInvite(invited);
          setDialog('invite');
        }
      } catch (failure) {
        if (mounted) setError(errorMessage(failure));
      }
    })();
    return () => { mounted = false; };
  }, [load]);

  useEffect(() => {
    startTracking();
    track('page_view', { page: 'game' });
    if (!navigator.onLine) track('offline_open');
  }, []);

  useSoundtrack({ music, sound, ducked: audio.playing, mood: chooseMood() });
  function chooseMood(): Mood {
    if (view !== 'career') return 'lounge';
    if (lessonOpen) return lessonSolved ? 'fiesta' : 'quiz';
    if (specialRound) return 'wildcard';
    return complete && !result ? 'fiesta' : 'day';
  }
  function chooseScene(): SceneMode {
    if (lessonOpen) return lessonSolved ? 'night' : 'dusk';
    return specialRound ? 'night' : 'day';
  }

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const pauseWhenHidden = () => { if (document.hidden) setAuto(false); };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, []);
  // A new quiz starts with a clean board and a full countdown.
  const [quizId, setQuizId] = useState(pending?.id);
  if (quizId !== pending?.id) {
    setQuizId(pending?.id);
    setTiles([]);
    setCountdownPaused(false);
    setCountdown(AUTO_CONTINUE_SECONDS);
  }

  /** Runs one server action at a time, and shows its error if it fails. */
  async function exclusively(setWorking: (working: boolean) => void, action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setWorking(true);
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      locked.current = false;
      setWorking(false);
    }
  }

  function clearRound() {
    setResult(null);
    setSpunQuestion(null);
    setRotation(0);
    setCounterTarget(0);
  }

  const spin = useCallback(async () => {
    const before = readLatest();
    if (locked.current || !before || before.state.pending || isCareerComplete(before.state)) return;
    locked.current = true;
    arcade.unlock();
    arcade.click();
    const asked = getSpinQuestion(before.state, before.phrases);
    setBusy(true);
    setError('');
    setSpinning(true);
    setResult(null);
    setSpunQuestion(asked);
    setRotation(0);
    setCounterTarget(0);
    try {
      // The server has already picked the result. Aim the wheel at it, and save it once the wheel stops.
      const next = await request('spin'), event = next.event!, spun = event.wheel || asked;
      setSpunQuestion(spun);
      if (spun.presentation === 'counter') setCounterTarget(Number(event.outcome) || 0);
      else setRotation(landingRotation(spun.options, event.optionIndex ?? 0));
      arcade.spin(spinDuration);
      await wait(spinDuration + 90);
      setWorkspaceHeight(document.querySelector('.workspace')?.getBoundingClientRect().height || document.documentElement.scrollHeight);
      setSnapshot(next);
      setResult(event);
      arcade.result(!!event.awardId);
      track('spin', { q: spun.id.replace(/[0-9_].*$/, ''), award: !!event.awardId });
      if (isCareerComplete(next.state)) track('career_complete', { overall: next.state.profile?.overall || 0 });
    } catch (failure) {
      setError(errorMessage(failure));
      setAuto(false);
    } finally {
      arcade.stopSpin();
      locked.current = false;
      setBusy(false);
      setSpinning(false);
    }
  }, [spinDuration, readLatest, request, setSnapshot]);

  const interrupted = view !== 'career' || dialog === 'settings' || dialog === 'help' || audio.playing;
  const finished = complete && !result;
  if (auto && finished && !busy && !pending && !interrupted && !openPhrase) setAuto(false);
  // Auto-spin: show each result for a moment, then spin again. It waits for quizzes and stops at the end.
  useEffect(() => {
    if (!auto || finished || busy || (pending && !result) || interrupted || openPhrase) return;
    const timer = result
      ? setTimeout(() => { clearRound(); if (complete) setAuto(false); }, 1100 / speed)
      : setTimeout(spin, 600 / speed);
    return () => clearTimeout(timer);
  }, [auto, finished, busy, pending, result, complete, interrupted, openPhrase, speed, spin]);

  const continueCareer = () => exclusively(setAnswerBusy, async () => {
    await act('continue');
    clearRound();
    setCountdownPaused(false);
  });
  // Auto-spin also leaves a solved quiz, after a countdown the player can pause.
  useEffect(() => {
    if (!auto || !pending?.solved || countdownPaused || answerBusy || interrupted) return;
    const timer = countdown > 0
      ? setTimeout(() => setCountdown((seconds) => seconds - 1), 1000)
      : setTimeout(() => { void continueCareer(); }, 0);
    return () => clearTimeout(timer);
  }, [auto, pending?.solved, countdownPaused, answerBusy, countdown, interrupted]);

  const answer = (text: string) => {
    if (!pending || pending.solved) return;
    void exclusively(setAnswerBusy, async () => {
      setError('');
      const { correct } = await act('answer', { challengeId: pending.id, answer: text });
      arcade.unlock();
      track('quiz_answer', { correct: !!correct, mode: pending.mode, level: pending.level || 0, first: pending.tries === 0, gap_h: recallGap(state.reviews[pending.phraseId]) });
      if (correct) { arcade.correct(); setCountdownPaused(true); }
      else arcade.wrong();
      setCountdown(AUTO_CONTINUE_SECONDS);
    });
  };

  const shoot = (shot: ShotResult) => {
    if (!pending) return;
    void exclusively(setAnswerBusy, async () => {
      setError('');
      if (shot === 'bullseye') arcade.correct();
      else arcade.wrong();
      await act('shot', { challengeId: pending.id, result: shot });
      track('shot', { result: shot });
    });
  };

  const restart = (nationality: string) => exclusively(setBusy, async () => {
    setAuto(false);
    setError('');
    await act('restart', nationality ? { nationality } : {});
    track('restart', { nat: nationality || 'random' });
    clearRound();
    setView('career');
    setDialog(null);
    setOpenPhrase(null);
    setTiles([]);
    setCountdownPaused(false);
    audio.stop();
  });

  const joinInvite = () => exclusively(setBusy, async () => {
    setError('');
    await acceptInvite(invite);
    await load();
    closeInvite();
    setNotice('Career connected.');
  });
  function closeInvite() {
    history.replaceState(null, '', '/');
    setError('');
    setDialog(null);
  }

  const equipKit = (kit: string) => exclusively(setBusy, async () => {
    await act('kit', { kit });
    setNotice('Kit equipped.');
  });

  function spinOrNext() {
    arcade.unlock();
    if (result) clearRound();
    else void spin();
  }
  function mainLabel() {
    if (finishedProfile) return 'Play again';
    if (busy) return '…';
    if (result) return complete ? 'See career' : pending ? 'Tagalog time!' : 'Next';
    if (isWildcard(question)) return 'Draw';
    return question.presentation === 'counter' ? 'Roll' : 'Spin';
  }

  function playAgain() {
    arcade.unlock();
    act('season').then(clearRound).catch((failure) => setError(errorMessage(failure)));
  }

  function changeView(next: View) {
    setView(next);
    setAuto(false);
    setError('');
  }
  function openFromTop(next: View) {
    changeView(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function openPhrases(category: Category) {
    setFilter(category);
    openFromTop('phrasebook');
  }
  function askToRestart() {
    setAuto(false);
    setRestartCountry('');
    setDialog('restart');
  }
  function toggleSound() { arcade.unlock(); setSound(!sound); }
  function toggleMusic() { arcade.unlock(); setMusic(!music); }
  function toggleGlasses() {
    const on = !glasses, line = on ? GLASSES_ON : GLASSES_OFF;
    arcade.unlock();
    arcade.glasses(on);
    setGlasses(on);
    setNotice(`${line.tl} ${line.en}`);
  }
  function listen(phrase: Phrase) {
    setCountdownPaused(true);
    void audio.play(phrase);
  }
  async function copyInvite() {
    if (!snapshot?.invite) return;
    try {
      await navigator.clipboard.writeText(`${siteOrigin()}/?join=${snapshot.invite}`);
      setNotice('Career invite copied.');
    } catch {
      setNotice('Clipboard unavailable. Try again in a browser tab.');
    }
  }

  // The iPhone app leaves the BBC headlines out: Apple asks apps to have permission for other sites' content.
  const showNews = !inApp(), tabs = showNews ? NAVIGATION : NAVIGATION.filter(([id]) => id !== 'news');
  const navigation: [View, string][] = snapshot?.role === 'owner' ? [...tabs, ['studio', 'Studio']] : tabs;
  return (
    <div className={`app-shell ${view === 'career' ? 'play-mode' : ''} ${glasses ? 'glasses-mode' : ''}`}>
      {view === 'career' && <Scene mode={chooseScene()} keeper={lessonOpen && !lessonSolved} fireworks={lessonSolved} still={reduced} glasses={glasses} />}

      {lesson && <div aria-hidden="true" style={{ height: workspaceHeight }} />}
      {!lesson && (
        <div className="workspace">
          {view !== 'career' && (
            <header className="topbar">
              <button className="adventure-brand" onClick={() => changeView('career')} aria-label="Laro FC home"><PixelBall size={27} /><span>LARO FC</span></button>
              <div className="breadcrumb"><span>HYUNG’S CAREER</span><ChevronRight size={13} /><b>{VIEW_TITLES[view]}</b></div>
              <div className="top-actions">
                <button className="restart-button" disabled={!canRestart} onClick={askToRestart}>RESTART</button>
                <span className="save-status"><i />{ready ? 'SAVED' : 'CONNECTING'}</span>
                <div className="xp-counter"><Zap size={15} fill="currentColor" />{state.xp.toLocaleString()}<span>XP</span></div>
                <button className="icon-button" title={sound ? 'Mute game sounds' : 'Enable game sounds'} aria-label={sound ? 'Mute game sounds' : 'Enable game sounds'} onClick={toggleSound}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
                <GlassesButton on={glasses} onClick={toggleGlasses} className="icon-button glasses-button" />
                <button className="icon-button" aria-label="Game settings" onClick={() => setDialog('settings')}><Settings2 size={18} /></button>
                <div className="user-avatar">H<span /></div>
              </div>
            </header>
          )}
          <main>
            {!online && <div className="offline-banner" role="status"><b>You’re offline.</b> Your saved career, trophies and phrasebook still work. Spins and quizzes come back when you reconnect.</div>}
            {error && (
              <div className="error-banner" role="alert">
                <span>{error}</span>
                {!ready && <button onClick={() => load().then(() => setError('')).catch((failure) => setError(errorMessage(failure)))}>Retry</button>}
                <button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button>
              </div>
            )}
            {view === 'career' && (
              <div id="career-quest" tabIndex={-1} className="play-screen">
                <div className="play-stage">
                  <Hud state={state} progress={progress} glasses={glasses} onToggleGlasses={toggleGlasses} onSettings={() => setDialog('settings')} />
                  {finishedProfile
                    ? <CareerCard profile={finishedProfile} trophies={state.trophies} glasses={glasses} />
                    : <Round
                      question={question} result={result} profile={profile} spinning={spinning} rotation={rotation}
                      counterTarget={counterTarget} duration={spinDuration} reduced={reduced}
                      wheelDisabled={!ready || busy || !!pending} onWheel={spinOrNext}
                    />}
                  <PlayButtons
                    label={mainLabel()} disabled={!finishedProfile && (!ready || busy || (!!pending && !result))}
                    onPress={finishedProfile ? playAgain : spinOrNext} showControls={!finishedProfile}
                    ready={ready} busy={busy} auto={auto} speed={speed} canRestart={canRestart}
                    onToggleAuto={() => { arcade.unlock(); arcade.click(); setAuto(!auto); }}
                    onToggleSpeed={() => setSpeed(speed === 1 ? 2 : 1)} onRestart={askToRestart}
                  />
                </div>
                <CareerDetails state={state} onOpenPhrases={openPhrases} onOpenNews={showNews ? () => openFromTop('news') : undefined} />
              </div>
            )}
            {view === 'phrasebook' && <Phrasebook state={state} phrases={phrases} filter={filter} onFilter={setFilter} onOpen={setOpenPhrase} />}
            {view === 'locker' && <Locker state={state} busy={!ready || busy} onEquip={equipKit} />}
            {view === 'studio' && <Studio state={state} phrases={phrases} ready={ready} onEdit={setEditing} onCopyInvite={copyInvite} />}
            {view === 'news' && <NewsDesk />}
          </main>
          <nav className="mobile-nav" aria-label="Game navigation">
            {navigation.map(([id, label]) => <button key={id} aria-label={label} aria-current={view === id ? 'page' : undefined} className={view === id ? 'active' : ''} onClick={() => changeView(id)}><NavIcon name={id} /></button>)}
          </nav>
        </div>
      )}

      {lesson && (
        <Lesson
          {...lesson} busy={answerBusy} audioPlaying={audio.playing} reduced={reduced} glasses={glasses}
          countdown={auto ? countdown : null} countdownPaused={countdownPaused} tiles={tiles} onTilesChange={setTiles}
          onAnswer={answer} onShot={shoot} onContinue={continueCareer} onLeave={() => { setAuto(false); setView('phrasebook'); }}
          onListen={() => listen(lesson.phrase)} onToggleGlasses={toggleGlasses} onToggleCountdown={() => setCountdownPaused(!countdownPaused)}
        />
      )}
      {openPhrase && <PhraseDialog phrase={openPhrase} onListen={() => listen(openPhrase)} onClose={() => { setOpenPhrase(null); audio.stop(); }} />}
      {dialog === 'restart' && <RestartDialog busy={busy} error={error} country={restartCountry} onCountry={setRestartCountry} onRestart={restart} onClose={() => setDialog(null)} />}
      {dialog === 'invite' && <InviteDialog busy={busy} error={error} onJoin={joinInvite} onClose={closeInvite} />}
      {dialog === 'settings' && <SettingsDialog preferences={preferences} canRestart={canRestart} onToggleSound={toggleSound} onToggleMusic={toggleMusic} onToggleGlasses={toggleGlasses} onHelp={() => setDialog('help')} onRestart={askToRestart} onClose={() => setDialog(null)} />}
      {dialog === 'help' && <HelpDialog onClose={() => setDialog(null)} />}
      {editing && <PhraseEditor phrase={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSave={async () => { await load(); setEditing(null); setNotice('Phrase saved.'); }} />}
      {notice && <div className="toast" role="status"><CircleCheck size={19} /><span>{notice}</span><button aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={15} /></button></div>}
    </div>
  );
}

/** Counts a first play once per device. Careers with spins from before analytics existed are marked existing. */
function trackFirstPlay(existing: boolean) {
  try {
    if (localStorage.getItem('laro-played')) return;
    localStorage.setItem('laro-played', '1');
    track('play_start', { existing });
  } catch { /* storage blocked */ }
}

/** Offline, the saved career and phrasebook keep working from this device's copy. */
function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return online;
}

function useSoundtrack({ music, sound, ducked, mood }: { music: boolean; sound: boolean; ducked: boolean; mood: Mood }) {
  useEffect(() => { arcade.setMusic(music); }, [music]);
  useEffect(() => { arcade.duck(ducked); }, [ducked]);
  useEffect(() => { arcade.setEnabled(sound); }, [sound]);
  useEffect(() => { arcade.setMood(mood); }, [mood]);
  useEffect(() => {
    // Browsers only start audio after a gesture, and iOS Safari only accepts some kinds, so every tap retries.
    const unlock = () => arcade.unlock(), gestures = ['pointerdown', 'click', 'touchend', 'keydown'];
    gestures.forEach((gesture) => window.addEventListener(gesture, unlock, { passive: true }));
    return () => {
      gestures.forEach((gesture) => window.removeEventListener(gesture, unlock));
      arcade.stopSpin();
    };
  }, []);
}

/** The page behind a dialog must not scroll. */
function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, [active]);
}

/** When a quiz closes, bring the wheel back into view and move keyboard focus to it. */
function useReturnToWheel(lessonOpen: boolean, view: View) {
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    if (wasOpen.current && !lessonOpen && view === 'career') {
      const wheel = document.getElementById('career-quest');
      const show = () => {
        wheel?.scrollIntoView({ block: 'start', behavior: 'instant' });
        wheel?.focus({ preventScroll: true });
      };
      show();
      requestAnimationFrame(show); // again once the page has its full height back
    }
    wasOpen.current = lessonOpen;
  }, [lessonOpen, view]);
}
