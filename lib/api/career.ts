import { answerChallenge, isCareerComplete, nationalityLabels, nextSeason, restartCareer, spinCareer, takeShot } from '../engine';
import { ApiError, checkVersion, db, json, prior, requestId, save, snapshot, type Context } from '../server';
import type { Career } from '../types';

type Body = Record<string, unknown>;
/** What an action changed, plus anything the browser needs to animate it. */
type Change = { state: Career; reply?: Record<string, unknown> };

const KIT_PRICES: Record<string, number> = { lime: 0, blue: 150, rose: 300, gold: 600 };

function openChallenge({ state }: Context, body: Body) {
  if (body.challengeId !== state.pending?.id) throw new ApiError(409, 'This conversation has already moved on.');
  return state.pending;
}

/** Every change to a career. Each one checks the rules and returns the next state; saving it happens in one place, below. */
export const CAREER_ACTIONS: Record<string, (c: Context, body: Body, id: string) => Change> = {
  spin(c, _body, id) {
    if (c.state.pending) throw new ApiError(400, 'Finish your conversation before the next spin.');
    if (isCareerComplete(c.state)) throw new ApiError(400, 'Career complete. Start a new career.');
    const { state, event } = spinCareer(c.state, c.phrases, id);
    return { state, reply: { event } };
  },
  answer(c, body) {
    const challenge = openChallenge(c, body);
    if (typeof body.answer !== 'string' || body.answer.length > 400) throw new ApiError(400, 'Choose an answer.');
    if (challenge?.shot === 'pending') throw new ApiError(400, 'Take your penalty shot first.');
    const { state, correct } = answerChallenge(c.state, c.phrases, body.answer);
    return { state, reply: { correct } };
  },
  shot(c, body) {
    const challenge = openChallenge(c, body), result = String(body.result);
    if (!['bullseye', 'hit', 'miss'].includes(result)) throw new ApiError(400, 'Please check your shot.');
    if (challenge?.shot !== 'pending') throw new ApiError(400, 'There is no penalty shot to take.');
    const state = takeShot(c.state, result);
    return { state, reply: { shot: state.pending?.lastShot } };
  },
  continue(c) {
    if (!c.state.pending?.solved) throw new ApiError(400, 'Finish your conversation first.');
    return { state: { ...c.state, pending: null } };
  },
  kit(c, body) {
    const kit = String(body.kit);
    if (!Object.hasOwn(KIT_PRICES, kit) || c.state.xp < KIT_PRICES[kit]) throw new ApiError(400, 'Keep playing to unlock this kit.');
    return { state: { ...c.state, kit } };
  },
  restart(c, body) {
    const { nationality } = body;
    if (nationality === undefined) return { state: restartCareer(c.state) };
    if (typeof nationality !== 'string' || !nationalityLabels().includes(nationality)) throw new ApiError(400, 'Choose a listed nationality.');
    return { state: restartCareer(c.state, nationality) };
  },
  season(c) {
    if (!isCareerComplete(c.state) || c.state.pending) throw new ApiError(400, 'Finish this career and any open quiz first.');
    return { state: nextSeason(c.state) };
  },
};

/** Runs one action. A repeated request ID gets its saved reply back and changes nothing. */
export async function runCareerAction(c: Context, action: string, body: Body) {
  const id = requestId(body.requestId);
  const previous = await prior(c, id);
  if (previous) return json({ ...snapshot(c), ...JSON.parse(previous.payload), replayed: true });
  checkVersion(c, body.version);
  const { state, reply = {} } = CAREER_ACTIONS[action](c, body, id);
  await save(c, state, id, reply);
  return json({ ...snapshot(c), ...reply });
}

/** Moves the player into the career an invite belongs to, as a learner. */
export async function joinCareer(c: Context, { invite }: Body) {
  if (typeof invite !== 'string' || !/^\w{32}$/.test(invite)) throw new ApiError(400, 'This invite is not valid.');
  const target = await db().prepare('SELECT id FROM clubs WHERE invite=?').bind(invite).first<{ id: string }>();
  if (!target) throw new ApiError(404, 'This invite could not be found.');
  if (target.id !== c.club) await db().prepare("UPDATE members SET club=?,role='learner' WHERE actor=?").bind(target.id, c.actor).run();
  return json({ ok: true });
}
