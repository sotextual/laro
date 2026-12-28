'use client';
import { GLASSES, PAROL, Sprite } from '../art';
import { Keeper } from '../penalty-shot';

export type SceneMode = 'day' | 'dusk' | 'night';
type SceneProps = { mode: SceneMode; keeper: boolean; fireworks: boolean; still: boolean; glasses: boolean };

/** The animated pixel-art world behind the game. */
export function Scene({ mode, keeper, fireworks, still, glasses }: SceneProps) {
  return (
    <div className={`scene ${still ? 'still' : ''}`} aria-hidden="true">
      <div className="scene-stage">
        <img className="scene-base" src={`/art/base-${mode}.png`} alt="" />
        {mode === 'night' && <img className="scene-stars" src="/art/stars.png" alt="" />}
        <div className={`scene-sky ${mode}`}><img className="scene-clouds" src={`/art/clouds-${mode}.png`} alt="" /></div>
        <div className="scene-smoke" style={{ backgroundImage: `url(/art/smoke-${mode}.png)` }} />
        {glasses && <Sprite {...GLASSES} className="scene-volcano-glasses" />}
        {mode !== 'night' && <><Sprite {...PAROL} className="scene-parol one" /><Sprite {...PAROL} className="scene-parol two" /></>}
        {mode === 'day' && <><div className="scene-birds" /><img className="scene-jeep" src="/art/jeep.png" alt="" /></>}
        {keeper && <div className="scene-keeper"><Keeper className="keeper-art" />{glasses && <Sprite {...GLASSES} className="keeper-glasses" />}</div>}
        {fireworks && <><div className="scene-burst gold" /><div className="scene-burst pink" /><div className="scene-burst mint" /></>}
        <img className="scene-grass" src={`/art/grass-${mode}.png`} alt="" />
      </div>
    </div>
  );
}
