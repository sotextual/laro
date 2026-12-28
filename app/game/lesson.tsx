'use client';
// The Tagalog quiz that follows a spin: a question, a penalty shot after each miss, then a review of the phrase.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { QUIZ_LEVELS, type ShotResult } from '@/lib/engine';
import type { quizView } from '@/lib/quiz';
import type { Category, Challenge, Phrase } from '@/lib/types';
import PenaltyShot, { SHOT_LABEL } from '../penalty-shot';
import { WordReview } from './phrase-notes';
import { GlassesButton, ListenIcon, trapTab } from './ui';

export type Quiz = ReturnType<typeof quizView>;

// Who says the quiz line, in the style of an RPG dialogue box: someone who would really say the phrase.
const SPEAKERS: Record<Category, string> = { Lambing: 'Your partner', Family: 'Lola', Barkada: 'Barkada', Matchday: 'Coach Jun', 'Pop culture': 'Tita Baby' };

type LessonProps = {
  challenge: Challenge; phrase: Phrase; quiz: Quiz;
  busy: boolean; audioPlaying: boolean; reduced: boolean; glasses: boolean;
  /** Seconds left before auto-spin moves on, or null when auto-spin is off. */
  countdown: number | null; countdownPaused: boolean;
  /** Word-order tiles tapped so far, by position. Kept by the game so a penalty shot doesn't clear them. */
  tiles: number[]; onTilesChange: (tiles: number[]) => void;
  onAnswer: (answer: string) => void; onShot: (result: ShotResult) => void; onContinue: () => void; onLeave: () => void;
  onListen: () => void; onToggleGlasses: () => void; onToggleCountdown: () => void;
};

export function Lesson(props: LessonProps) {
  const { challenge, glasses, onLeave, onToggleGlasses } = props;
  const dialog = useRef<HTMLElement>(null), leave = useRef(onLeave);
  useLayoutEffect(() => { leave.current = onLeave; });
  useEffect(() => {
    const answerBox = dialog.current?.querySelector<HTMLElement>('input[name=answer]');
    (answerBox || dialog.current)?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') leave.current();
      trapTab(event, dialog.current, 'button:not(:disabled)');
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [challenge.id, challenge.solved]);

  return (
    <section className="penalty" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="lesson-title">
      <div className="penalty-top">
        <GlassesButton on={glasses} onClick={onToggleGlasses} className="penalty-close glasses-button" />
        <button className="penalty-close" aria-label="Save and leave quiz" onClick={onLeave}><X size={24} /></button>
      </div>
      {challenge.solved ? <Solved {...props} /> : <Question {...props} />}
    </section>
  );
}

function Solved({ challenge, phrase, busy, audioPlaying, countdown, countdownPaused, onContinue, onListen, onToggleCountdown }: LessonProps) {
  const { training, earned, tries, boost = 0 } = challenge, gained = training?.delta ?? 0;
  return <>
    <div className="penalty-score" id="lesson-title">
      {tries === 1 ? <img src="/art/gool.png" alt="Goooool!" /> : <div className="game-title">Rebound!</div>}
      <div className="penalty-xp">{earned ? `+${earned} XP` : 'Rebounds don’t earn XP'}</div>
      <div className="penalty-chips">
        {/* Attributes are stored out of 100 and shown out of 10. */}
        {training && <span className="penalty-chip">{training.label}{gained > 0 ? ` +${gained / 10}` : ' stays the same'}</span>}
        {boost > 0 && <span className="penalty-chip luck">{`+${boost} lucky ${boost === 1 ? 'spin' : 'spins'}`}</span>}
      </div>
    </div>
    <div className="penalty-actions">
      <div className="penalty-review"><WordReview key={challenge.id} phrase={phrase} /></div>
      <div className="penalty-row">
        <button className="penalty-listen" aria-label="Listen" onClick={onListen} disabled={audioPlaying}><ListenIcon /></button>
        <button className="game-cta" onClick={onContinue} disabled={busy}>Next</button>
      </div>
      {countdown !== null && <button className="text-button countdown" onClick={onToggleCountdown}>{countdownPaused ? 'Auto-continue paused' : `Continuing in ${countdown}s · tap to pause`}</button>}
    </div>
  </>;
}

function Question({ challenge, phrase, quiz, busy, audioPlaying, reduced, tiles, onTilesChange, onAnswer, onShot, onListen }: LessonProps) {
  const { level, training, lastShot, feedback, mode } = challenge;
  // Hearing the phrase would give the answer away when the exercise is to produce it.
  const audioIsAnswer = mode === 'translate' || mode === 'type';
  return <>
    <div className="penalty-hero">
      {!!level && (
        <p className="quiz-level" aria-label={`Quiz level ${level} of ${QUIZ_LEVELS.length}: ${QUIZ_LEVELS[level - 1]}`}>
          <span aria-hidden="true">{QUIZ_LEVELS.map((name, index) => <i key={name} className={index < level ? 'on' : ''} />)}</span>{QUIZ_LEVELS[level - 1]}
        </p>
      )}
      {quiz.scene && <p className="quiz-scene"><span>SCENE</span>{quiz.scene}</p>}
      <div className="rpg-dialog">
        <span className="rpg-name">{SPEAKERS[phrase.category] || 'Your partner'}</span>
        <p className="penalty-prompt">{quiz.prompt}</p>
        <h1 className="game-title" id="lesson-title">{quiz.title}</h1>
        {quiz.support && <p className="quiz-support">{`Means: “${quiz.support}”`}</p>}
        <span className="rpg-more" aria-hidden="true">▾</span>
      </div>
      {training && <span className="penalty-chip">{`${training.label} +1 if you get it`}</span>}
      <button className="penalty-listen" aria-label="Listen" onClick={onListen} disabled={audioPlaying || audioIsAnswer}><ListenIcon /></button>
    </div>
    <div className="penalty-actions">
      {challenge.shot === 'pending'
        ? <PenaltyShot key={`${challenge.id}-${challenge.tries}`} disabled={busy} slow={reduced} onShot={onShot} />
        : <>
          {lastShot && <p className={`shot-result ${lastShot.result}`} role="status">{SHOT_LABEL[lastShot.result]}</p>}
          {feedback && <p className="penalty-miss" role="status">{feedback}</p>}
          {quiz.hint && <p className="quiz-hint" role="status"><span>HINT</span>{quiz.hint}</p>}
          {mode === 'build' ? <WordOrder words={challenge.options} picked={tiles} onPick={onTilesChange} busy={busy} onAnswer={onAnswer} />
            : mode === 'type' ? <TypedAnswer key={challenge.tries} busy={busy} onAnswer={onAnswer} />
              : <div className="answer-options">{quiz.options.map((option) => <button key={option} disabled={busy} onClick={() => onAnswer(option)}>{option}</button>)}</div>}
        </>}
    </div>
  </>;
}

type AnswerProps = { busy: boolean; onAnswer: (answer: string) => void };

/** Tap the words into order. Tiles are tracked by position, because a phrase can repeat a word. */
function WordOrder({ words, picked, onPick, busy, onAnswer }: AnswerProps & { words: string[]; picked: number[]; onPick: (tiles: number[]) => void }) {
  return <>
    <div className="tile-answer">
      {picked.length
        ? picked.map((tile, index) => <button key={index} onClick={() => onPick(picked.filter((_, other) => other !== index))}>{words[tile]}</button>)
        : <span>I-tap ang words in order</span>}
    </div>
    <div className="word-tiles">{words.map((word, tile) => <button key={tile} disabled={picked.includes(tile)} onClick={() => onPick([...picked, tile])}>{word}</button>)}</div>
    <button className="game-cta" disabled={busy || !picked.length} onClick={() => onAnswer(picked.map((tile) => words[tile]).join(' '))}>Shoot</button>
  </>;
}

function TypedAnswer({ busy, onAnswer }: AnswerProps) {
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const typed = String(new FormData(event.currentTarget).get('answer') || '');
      if (typed.trim()) onAnswer(typed);
    }}>
      <input name="answer" aria-label="Type it in Tagalog" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Type it in Tagalog" />
      <button className="game-cta" type="submit" disabled={busy}>Shoot</button>
    </form>
  );
}
