'use client';
// Two ways to take a phrase apart: the full notes in the phrasebook, and the tap-a-word review after a quiz.
import { useState } from 'react';
import { AGREE_EXAMPLES, PHRASE_GUIDE } from '@/lib/phrase-guide';
import type { Phrase } from '@/lib/types';

export function PhraseNotes({ phrase }: { phrase: Phrase }) {
  const guide = PHRASE_GUIDE[phrase.id];
  const parts = guide?.parts || phrase.phrase.split(/\s+/).map((word) => ({ word, meaning: '' }));
  return (
    <section className="phrase-breakdown" aria-label="Phrase breakdown">
      <h3>1. Follow the word order</h3>
      <p className="breakdown-caption">Read left to right. These are meaning notes, not a literal English sentence.</p>
      <ol className="word-map">
        {parts.map((part, index) => <li key={index}><small>{index + 1}</small><b>{part.word}</b>{part.meaning && <span>{part.meaning}</span>}</li>)}
      </ol>
      <h3>2. Why it works</h3>
      <p>{guide?.why || phrase.context}</p>
      {guide && <>
        <h3>3. In a conversation</h3>
        <p className="taglish-example">{guide.taglish}</p>
        <small>Casual Taglish. Wording varies by person and situation.</small>
        {guide.pattern && (
          <div className="pattern-practice">
            <h3>4. Use the same pattern</h3>
            <p className="sentence-pattern">{guide.pattern}</p>
            <p>Keep the pattern. Swap in a word you already know.</p>
            <ul>{guide.swaps?.map((swap) => <li key={swap}>{swap}</li>)}</ul>
          </div>
        )}
      </>}
    </section>
  );
}

// Steps around the color wheel by the golden angle, so neighboring words always contrast.
const wordColor = (index: number) => `hsl(${(39 + index * 137.5) % 360} 80% 78%)`;

export function WordReview({ phrase }: { phrase: Phrase }) {
  const [selected, setSelected] = useState(0);
  const words = phrase.phrase.trim().split(/\s+/), guide = PHRASE_GUIDE[phrase.id], part = guide?.parts[selected];
  const [use, example, translation] = (phrase.id === 'taglish-agree' && AGREE_EXAMPLES[selected]) || [];
  return (
    <div className="word-review">
      <h2 id="lesson-title" className="review-accessible-title">{phrase.phrase}</h2>
      <p className="review-instruction">Tap a word to see how it’s used.</p>
      <div className="review-words" role="group" aria-label="Words in sentence order">
        {words.map((word, index) => (
          <button key={index} type="button" aria-pressed={selected === index} aria-controls="word-use" style={{ color: wordColor(index) }} onClick={() => setSelected(index)}>
            <b>{word}</b>{guide?.parts[index] && <small>{guide.parts[index].meaning}</small>}
          </button>
        ))}
      </div>
      <p className="review-translation" data-testid="quiz-meaning">{phrase.meaning}</p>
      <div id="word-use" aria-live="polite" className="word-use">
        <h3 style={{ color: wordColor(selected) }}>{part?.word ?? words[selected]}</h3>
        <p>{use ?? part?.meaning ?? phrase.context}</p>
        <blockquote>{example ?? guide?.taglish ?? phrase.phrase}</blockquote>
        {translation && <small>{translation}</small>}
      </div>
      <details className="review-order">
        <summary>Word order &amp; practice</summary>
        <p>{guide?.why ?? phrase.context}</p>
        {guide?.pattern && <><b>{guide.pattern}</b><ul>{guide.swaps?.map((swap) => <li key={swap}>{swap}</li>)}</ul></>}
      </details>
    </div>
  );
}
