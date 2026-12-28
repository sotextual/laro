import type { CareerEvent, SpinQuestion } from '@/lib/types';
import type { SimProfile } from '@/lib/player-career';

export type View = 'career' | 'phrasebook' | 'locker' | 'news' | 'studio';

export const pad = (n: number) => String(n).padStart(2, '0');
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const isAttributeRound = (question: SpinQuestion) => /^stat[0-5]$/.test(question.id);
export const isWildcard = (question: SpinQuestion) => question.id === 'wildcard';
export const isPlotTwist = (question: SpinQuestion) => question.id.startsWith('twist');

/** After a spin, say what was rolled in plain words: an attribute reads as "Passing 7". */
export function resultHeading(question: SpinQuestion, result: CareerEvent, profile?: SimProfile) {
  const rating = /\((\d+)\)/.exec(result.title);
  if (!isAttributeRound(question) || !rating) return result.title;
  const attribute = profile?.stats[Number(question.id.slice('stat'.length))];
  return `${attribute?.label ?? ''} ${rating[1]}`.trim();
}

// The wheel's colors, chosen to keep its dark labels readable.
const WHEEL_COLORS = ['#f6c445', '#38b6a4', '#ea5f4d', '#4284dc', '#d96aa8'];
// Cached so an unchanged question keeps its identity, and the wheel is not redrawn on every render.
const painted = new WeakMap<SpinQuestion, SpinQuestion>();

export function paintQuestion(question: SpinQuestion): SpinQuestion {
  const cached = painted.get(question);
  if (cached) return cached;
  const options = question.options.map((option, index) => {
    // The last slice touches the first, so it must not repeat the first slice's color.
    const repeatsFirst = index > 0 && index === question.options.length - 1 && index % WHEEL_COLORS.length === 0;
    return { ...option, color: WHEEL_COLORS[repeatsFirst ? 2 : index % WHEEL_COLORS.length] };
  });
  const result = { ...question, options };
  painted.set(question, result);
  return result;
}
